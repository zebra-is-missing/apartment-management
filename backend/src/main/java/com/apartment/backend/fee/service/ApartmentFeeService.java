package com.apartment.backend.fee.service;

import com.apartment.backend.fee.dto.*;
import com.apartment.backend.fee.entity.*;
import com.apartment.backend.fee.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import static com.apartment.backend.fee.service.FeeRules.*;

@Service
@Transactional
public class ApartmentFeeService {
    private final ApartmentFeeRepository charges;
    private final FeeRepository fees;
    private final FeeApartmentRepository apartments;

    public ApartmentFeeService(ApartmentFeeRepository charges, FeeRepository fees, FeeApartmentRepository apartments) {
        this.charges = charges;
        this.fees = fees;
        this.apartments = apartments;
    }

    @Transactional(readOnly = true)
    public List<FeeApartment> getApartments() {
        return apartments.findAll();
    }

    @Transactional(readOnly = true)
    public List<ApartmentFeeResponse> getAllApartmentFees() {
        return responses(charges.findAll());
    }

    @Transactional(readOnly = true)
    public ApartmentFeeResponse getApartmentFeeById(Long id) {
        return responses(List.of(find(id))).get(0);
    }

    @Transactional(readOnly = true)
    public List<ApartmentFeeResponse> getFeesByApartmentId(Long id) {
        return responses(charges.findByApartmentId(id));
    }

    @Transactional(readOnly = true)
    public List<ApartmentFeeResponse> getFeesByPaymentStatus(String state) {
        if (!Set.of("UNPAID", "PARTIAL", "PAID", "OVERDUE").contains(state))
            throw bad("Trạng thái không hợp lệ");
        return getAllApartmentFees().stream().filter(c -> state.equals(c.paymentStatus())).toList();
    }

    public ApartmentFeeResponse createApartmentFee(ApartmentFeeRequest r) {
        if (r.apartmentId() == null)
            throw bad("Căn hộ chưa được đăng ký");
        FeeApartment a = apartments.findAll().stream().filter(x -> x.apartmentId().equals(r.apartmentId())).findFirst()
                .orElseThrow(() -> bad("Căn hộ chưa được đăng ký"));
        BigDecimal amount = money(r.amountDue(), true);
        Fee fee;
        if ("VOLUNTARY".equals(r.category())) {
            if (r.feeId() == null)
                throw bad("Vui lòng chọn quỹ");
            fee = fees.findForUpdate(r.feeId()).orElseThrow(() -> missing("Không tìm thấy quỹ"));
            if (!"DONATION".equals(fee.getFeeCode()) || !"OPEN".equals(status(fee, List.of())))
                throw conflict("Quỹ không mở thu");
        } else if ("OTHER".equals(r.category())) {
            fee = new Fee();
            fee.setFeeCode("OTHER");
            fee.setFeeName("Khác");
            fee.setFeeCategory("OTHER");
            fee.setCalculationType("FIXED");
            fee.setUnitPrice(BigDecimal.ZERO);
            fee.setIsActive(true);
            fee = fees.save(fee);
        } else
            throw bad("Khoản bắt buộc được tạo tự động từ loại phí");
        YearMonth period = YearMonth.from(today());
        ApartmentFee c = new ApartmentFee();
        c.setApartmentId(a.apartmentId());
        c.setFeeId(fee.getFeeId());
        c.setFeePeriod(period.toString());
        c.setAmountDue(amount);
        c.setDescription(r.description());
        c.setCreatedAt(LocalDateTime.now(ZONE));
        c.setDueDate(period.plusMonths(1).atEndOfMonth());
        c.setPaymentStatus("UNPAID");
        return response(charges.save(c), fee, a);
    }

    public ApartmentFeeResponse updateApartmentFee(Long id, ApartmentFeeRequest r) {
        ApartmentFee c = charges.findAllByIdsForUpdate(List.of(id)).stream().findFirst()
                .orElseThrow(() -> missing("Không tìm thấy khoản thu"));
        Fee fee = fees.findById(c.getFeeId()).orElseThrow(() -> missing("Không tìm thấy loại phí"));
        if (!provider(fee.getFeeCode()) || "PAID".equals(c.getPaymentStatus())
                || "PARTIAL".equals(c.getPaymentStatus()))
            throw conflict("Không thể sửa số tiền khoản thu này");
        c.setAmountDue(money(r.amountDue(), false));
        return responses(List.of(charges.save(c))).get(0);
    }

    public void deleteApartmentFee(Long id) {
        find(id);
        throw conflict("Không xóa khoản thu đã phát sinh");
    }

    private ApartmentFee find(Long id) {
        return charges.findById(id).orElseThrow(() -> missing("Không tìm thấy khoản thu"));
    }

    private List<ApartmentFeeResponse> responses(List<ApartmentFee> rows) {
        var fm = fees.findAll().stream().collect(Collectors.toMap(Fee::getFeeId, Function.identity()));
        var am = apartments.findAll().stream()
                .collect(Collectors.toMap(FeeApartment::apartmentId, Function.identity()));
        return rows.stream().map(c -> response(c, fm.get(c.getFeeId()), am.get(c.getApartmentId())))
                .sorted(Comparator.comparingInt((ApartmentFeeResponse c) -> switch (c.paymentStatus()) {
                    case "OVERDUE" -> 0;
                    case "UNPAID" -> 1;
                    default -> 2;
                })
                        .thenComparing(ApartmentFeeResponse::feePeriod, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(ApartmentFeeResponse::apartmentNumber, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(ApartmentFeeResponse::apartmentFeeId))
                .toList();
    }

    private ApartmentFeeResponse response(ApartmentFee c, Fee f, FeeApartment a) {
        return new ApartmentFeeResponse(c.getApartmentFeeId(), c.getApartmentId(), c.getFeeId(), c.getFeePeriod(),
                c.getAmountDue(), c.getDueDate(), paymentStatus(c),
                a == null ? "#" + c.getApartmentId() : a.apartmentNumber(), f.getFeeName(), f.getFeeCode(),
                f.getFeeCategory(), f.getCalculationType(), c.getDescription(), c.getCreatedAt(),
                c.getAreaSnapshot(), c.getMotorbikeSnapshot(), c.getCarSnapshot(),
                provider(f.getFeeCode()) && !Set.of("PAID", "PARTIAL").contains(c.getPaymentStatus()));
    }
}
