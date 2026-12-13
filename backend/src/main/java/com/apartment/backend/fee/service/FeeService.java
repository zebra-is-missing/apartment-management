package com.apartment.backend.fee.service;

import com.apartment.backend.fee.dto.*;
import com.apartment.backend.fee.entity.*;
import com.apartment.backend.fee.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;
import static com.apartment.backend.fee.service.FeeRules.*;

@Service
@Transactional
public class FeeService {
    private final FeeRepository fees;
    private final ApartmentFeeRepository charges;
    private final FeeApartmentRepository apartments;

    public FeeService(FeeRepository fees, ApartmentFeeRepository charges, FeeApartmentRepository apartments) {
        this.fees = fees;
        this.charges = charges;
        this.apartments = apartments;
    }

    @Transactional(readOnly = true)
    public List<FeeResponse> getAllFees() {
        var grouped = charges.findAll().stream().collect(Collectors.groupingBy(ApartmentFee::getFeeId));
        return fees.findAll().stream().filter(f -> !"OTHER".equals(f.getFeeCode()))
                .filter(f -> f.getFeeCode() != null || grouped.containsKey(f.getFeeId()))
                .map(f -> response(f, grouped.getOrDefault(f.getFeeId(), List.of()))).toList();
    }

    @Transactional(readOnly = true)
    public FeeResponse getFeeById(Long id) {
        return response(find(id), charges.findByFeeId(id));
    }

    public FeeResponse createFee(FeeRequest r) {
        String code = r.feeCode();
        if (code == null || (!MONTHLY.contains(code) && !"DONATION".equals(code)))
            throw bad("Loại phí không hợp lệ");
        Fee fee = new Fee();
        fee.setFeeCode(code);
        fee.setIsActive(true);
        fee.setDescription(r.description());
        fee.setFeeName(NAMES.get(code));
        fee.setUnitPrice(BigDecimal.ZERO);
        if ("DONATION".equals(code)) {
            String name = r.feeName() == null ? "" : r.feeName().trim();
            if (name.isEmpty() || name.length() > 100)
                throw bad("Tên quỹ phải từ 1 đến 100 ký tự");
            if (r.openFrom() == null || r.openUntil() == null || r.openUntil().isBefore(r.openFrom())
                    || r.openUntil().isBefore(today()))
                throw bad("Thời gian mở quỹ không hợp lệ");
            fee.setFeeName(name);
            fee.setFeeCategory("VOLUNTARY");
            fee.setCalculationType("DONATION");
            fee.setOpenFrom(r.openFrom());
            fee.setOpenUntil(r.openUntil());
            return response(fees.save(fee), List.of());
        }
        boolean parking = ParkingChargeService.CODE.equals(code);
        var period = parking ? month(r.feePeriod()) : billableMonth(r.feePeriod());
        var currentMonth = java.time.YearMonth.from(today());
        if (parking && period.isAfter(currentMonth)) throw bad("Chưa đến kỳ mở khoản thu");
        // Current parking generation and vehicle registration share apartment row locks.
        var parkingApartments = parking ? apartments.findAllForParkingGeneration() : List.<FeeApartment>of();
        fee.setFeePeriod(period.toString());
        var existing = fees.findByFeeCodeAndFeePeriod(code, period.toString());
        if (existing.isPresent()) {
            fee = existing.get();
            if (!parking || !ParkingChargeService.INCREMENTAL.equals(fee.getCalculationType()))
                throw conflict("Loại phí đã tồn tại trong kỳ thu này");
            fee.setDescription(r.description());
            parkingApartments = apartments.remainingForParking(fee.getFeeId());
        }
        fee.setFeeCategory("MANDATORY");
        if (area(code)) {
            BigDecimal price = r.unitPrice();
            if (price == null || price.compareTo(BigDecimal.valueOf("SERVICE".equals(code) ? 2500 : 7000)) < 0
                    || ("SERVICE".equals(code) && price.compareTo(BigDecimal.valueOf(16500)) > 0))
                throw bad("Mức thu nằm ngoài khoảng giá quy định");
            fee.setUnitPrice(money(price, true));
            fee.setCalculationType("AREA");
        } else
            fee.setCalculationType(provider(code) ? "PROVIDER" : "VEHICLE");
        List<FeeApartment> eligible = apartments.findOccupiedInPeriod(period);
        if (parking) {
            var occupiedIds = eligible.stream().map(FeeApartment::apartmentId).collect(Collectors.toSet());
            eligible = parkingApartments.stream()
                    .filter(a -> occupiedIds.contains(a.apartmentId()))
                    .filter(a -> a.motorbikeCount() > 0 || a.carCount() > 0)
                    .toList();
        }
        if (eligible.isEmpty()) throw bad("Không có căn hộ đủ điều kiện tính phí trong kỳ thu này");
        Fee saved = fees.saveAndFlush(fee);
        // Older incremental campaigns may already occupy slot 1.
        Map<Long, Integer> lastSequence = existing.isEmpty() ? Map.of() : charges.findByFeeId(saved.getFeeId())
                .stream().collect(Collectors.toMap(ApartmentFee::getApartmentId, ApartmentFee::getContributionNo, Math::max));
        List<ApartmentFee> generated = new ArrayList<>();
        for (FeeApartment a : eligible) {
            if (parking) {
                if (a.motorbikeCount() > 0)
                    generated.add(parkingRow(saved, a, 0, a.motorbikeCount(), 0));
                if (a.carCount() > 0) {
                    int sequence = Math.addExact(lastSequence.getOrDefault(a.apartmentId(), 0), 1);
                    generated.add(parkingRow(saved, a, sequence, 0, a.carCount()));
                }
                continue;
            }
            ApartmentFee c = new ApartmentFee();
            c.setApartmentId(a.apartmentId());
            c.setFeeId(saved.getFeeId());
            c.setFeePeriod(period.toString());
            c.setDueDate(period.plusMonths(1).atEndOfMonth());
            c.setPaymentStatus("UNPAID");
            c.setCreatedAt(java.time.LocalDateTime.now(ZONE));
            c.setDescription(r.description());
            if (area(code)) {
                c.setAreaSnapshot(a.area());
                c.setAmountDue(money(
                        a.area().multiply(saved.getUnitPrice()).setScale(2, java.math.RoundingMode.HALF_UP), false));
            } else
                c.setAmountDue(null);
            generated.add(c);
        }
        charges.saveAll(generated);
        return response(saved, existing.isPresent() ? charges.findByFeeId(saved.getFeeId()) : generated);
    }

    private ApartmentFee parkingRow(Fee fee, FeeApartment apartment, int sequence, int bikes, int cars) {
        var row = new ApartmentFee();
        row.setApartmentId(apartment.apartmentId());
        row.setFeeId(fee.getFeeId());
        row.setFeePeriod(fee.getFeePeriod());
        row.setContributionNo(sequence);
        row.setDueDate(month(fee.getFeePeriod()).plusMonths(1).atEndOfMonth());
        row.setCreatedAt(java.time.LocalDateTime.now(ZONE));
        row.setDescription(fee.getDescription());
        row.setMotorbikeSnapshot(bikes);
        row.setCarSnapshot(cars);
        row.setAmountDue(money(ParkingChargeService.monthlyAmount(bikes, cars), true));
        return row;
    }

    // Only description may change; financial terms cannot be retroactively altered.
    public FeeResponse updateFee(Long id, FeeRequest r) {
        Fee f = lock(id);
        f.setDescription(r.description());
        return response(fees.save(f), charges.findByFeeId(id));
    }

    public FeeResponse extendFund(Long id, java.time.LocalDate openUntil) {
        Fee f = lock(id);
        if (!"DONATION".equals(f.getFeeCode()) || !Boolean.TRUE.equals(f.getIsActive()))
            throw conflict("Chỉ gia hạn quỹ chưa bị đóng thủ công");
        if (openUntil == null || f.getOpenUntil() == null || !openUntil.isAfter(f.getOpenUntil())
                || openUntil.isBefore(today())) throw bad("Ngày kết thúc mới phải sau ngày kết thúc cũ và không trước hôm nay");
        f.setOpenUntil(openUntil);
        return response(fees.save(f), charges.findByFeeId(id));
    }

    public void deactivateFee(Long id) {
        Fee f = lock(id);
        f.setIsActive(false);
        fees.save(f);
    }

    private Fee find(Long id) {
        return fees.findById(id).orElseThrow(() -> missing("Không tìm thấy loại phí"));
    }

    private Fee lock(Long id) {
        return fees.findForUpdate(id).orElseThrow(() -> missing("Không tìm thấy loại phí"));
    }

    private FeeResponse response(Fee f, List<ApartmentFee> rows) {
        String status = status(f, rows);
        return new FeeResponse(f.getFeeId(), f.getFeeName(), f.getFeeCategory(), f.getCalculationType(),
                f.getUnitPrice(), "OPEN".equals(status), f.getDescription(), f.getFeeCode(), f.getFeePeriod(),
                f.getOpenFrom(), f.getOpenUntil(), status);
    }
}
