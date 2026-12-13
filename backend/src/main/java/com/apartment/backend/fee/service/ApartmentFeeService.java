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
    public List<FeeApartment> getApartments(String feePeriod) {
        return feePeriod == null ? apartments.findAll() : apartments.findOccupiedInPeriod(billableMonth(feePeriod));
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
        if (!"OTHER".equals(r.category())) {
            if ("VOLUNTARY".equals(r.category())) throw bad("Hãy sử dụng màn Thu quỹ để ghi nhận đóng góp trực tiếp.");
            throw bad("Khoản bắt buộc được tạo tự động từ loại phí");
        }
        YearMonth period = billableMonth(r.feePeriod());
        FeeApartment a = apartments.findOccupiedInPeriod(period).stream()
                .filter(x -> x.apartmentId().equals(r.apartmentId())).findFirst()
                .orElseThrow(() -> bad("Căn hộ không có cư dân trong kỳ thu hoặc chưa được đăng ký"));
        BigDecimal amount = money(r.amountDue(), true);
        String name = r.feeName() == null ? "" : r.feeName().trim();
        if (name.isEmpty() || name.length() > 100) throw bad("Tên khoản thu phải từ 1 đến 100 ký tự");
        Fee fee = fees.findFirstByFeeCodeAndFeeNameIgnoreCaseOrderByFeeIdAsc("OTHER", name)
                .map(existing -> fees.findForUpdate(existing.getFeeId()).orElseThrow())
                .orElseGet(() -> {
                    Fee created = new Fee();
                    created.setFeeCode("OTHER");
                    created.setFeeName(name);
                    created.setFeeCategory("MANDATORY");
                    created.setCalculationType("FIXED");
                    created.setUnitPrice(BigDecimal.ZERO);
                    created.setIsActive(true);
                    return fees.saveAndFlush(created);
                });
        if (charges.existsByApartmentIdAndFeeIdAndFeePeriod(a.apartmentId(), fee.getFeeId(), period.toString()))
            throw conflict("Căn hộ đã có khoản thu này trong kỳ");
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
        if (!(provider(fee.getFeeCode()) || "OTHER".equals(fee.getFeeCode())) || ("PAID".equals(c.getPaymentStatus()) && !zeroProvider(fee, c))
                || "PARTIAL".equals(c.getPaymentStatus()))
            throw conflict("Không thể sửa số tiền khoản thu này");
        if (charges.countPaymentDetails(id) > 0) throw conflict("Khoản đã phát sinh thanh toán");
        if (provider(fee.getFeeCode()) || "OTHER".equals(fee.getFeeCode())) billableMonth(c.getFeePeriod());
        BigDecimal amount = money(r.amountDue(), "OTHER".equals(fee.getFeeCode()));
        if (provider(fee.getFeeCode())) setUtilityAmount(c, amount);
        else c.setAmountDue(amount);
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

    private String chargeName(ApartmentFee row, Fee fee) {
        if (ParkingChargeService.CODE.equals(fee.getFeeCode())) {
            if (Integer.valueOf(0).equals(row.getCarSnapshot()) && row.getMotorbikeSnapshot() != null
                    && row.getMotorbikeSnapshot() > 0) return "Phí xe máy";
            if (Integer.valueOf(0).equals(row.getMotorbikeSnapshot()) && row.getCarSnapshot() != null
                    && row.getCarSnapshot() > 0) return "Phí ô tô";
        }
        return fee.getFeeName();
    }

    private ApartmentFeeResponse response(ApartmentFee c, Fee f, FeeApartment a) {
        return new ApartmentFeeResponse(c.getApartmentFeeId(), c.getApartmentId(), c.getFeeId(), c.getFeePeriod(),
                c.getAmountDue(), c.getDueDate(), paymentStatus(c),
                a == null ? "#" + c.getApartmentId() : a.apartmentNumber(),
                chargeName(c, f), f.getFeeCode(),
                f.getFeeCategory(), f.getCalculationType(), c.getDescription(), c.getCreatedAt(),
                c.getAreaSnapshot(), c.getMotorbikeSnapshot(), c.getCarSnapshot(),
                (provider(f.getFeeCode()) || "OTHER".equals(f.getFeeCode())) && (!Set.of("PAID", "PARTIAL").contains(c.getPaymentStatus()) || zeroProvider(f, c) && "PAID".equals(c.getPaymentStatus())));
    }

@Transactional(readOnly = true)
public List<ApartmentFeeResponse> getFeesByFeeId(Long feeId) {

    Fee fee = fees.findById(feeId)
            .orElseThrow(() -> missing("Không tìm thấy loại phí"));

    if (!provider(fee.getFeeCode())) {
        throw bad("Chỉ áp dụng cho phí điện, nước và internet");
    }

    return responses(charges.findByFeeId(feeId));
}
@Transactional
public int bulkUpdateUtilityFees(BulkUtilityFeeRequest request) {

    // 1. Kiểm tra dữ liệu đầu vào
    if (request == null
            || request.feeId() == null
            || request.items() == null
            || request.items().isEmpty()) {
        throw bad("Danh sách khoản thu không hợp lệ");
    }

    // 2. Kiểm tra loại phí
    Fee fee = fees.findById(request.feeId())
            .orElseThrow(() -> missing("Không tìm thấy loại phí"));

    if (!provider(fee.getFeeCode())) {
        throw bad("Chỉ được nhập hàng loạt phí điện, nước và internet");
    }

    // 3. Kiểm tra ID bị trùng
    Set<Long> ids = new HashSet<>();

    for (BulkUtilityFeeRequest.Item item : request.items()) {

        if (item == null || item.apartmentFeeId() == null) {
            throw bad("ID khoản thu không hợp lệ");
        }

        if (!ids.add(item.apartmentFeeId())) {
            throw bad("Khoản thu bị trùng: " + item.apartmentFeeId());
        }

        money(item.amountDue(), false);
    }

    // 4. Lấy và khóa các khoản thu cần cập nhật
    List<ApartmentFee> lockedCharges =
            charges.findAllByIdsForUpdate(new ArrayList<>(ids));

    if (lockedCharges.size() != ids.size()) {
        throw missing("Một hoặc nhiều khoản thu không tồn tại");
    }

    Map<Long, ApartmentFee> chargeMap = lockedCharges.stream()
            .collect(Collectors.toMap(
                    ApartmentFee::getApartmentFeeId,
                    Function.identity()
            ));

    // 5. Kiểm tra và cập nhật số tiền
    for (BulkUtilityFeeRequest.Item item : request.items()) {

        ApartmentFee charge = chargeMap.get(item.apartmentFeeId());

        // Khoản thu phải thuộc đúng loại phí
        if (!Objects.equals(charge.getFeeId(), request.feeId())) {
            throw bad("Khoản thu không thuộc loại phí đang nhập");
        }

        billableMonth(charge.getFeePeriod());
        if (charges.countPaymentDetails(charge.getApartmentFeeId()) > 0) throw conflict("Khoản đã phát sinh thanh toán");

        // Không sửa khoản đã phát sinh thanh toán
        if (("PAID".equals(charge.getPaymentStatus()) && !zeroProvider(fee, charge))
                || "PARTIAL".equals(charge.getPaymentStatus())) {

            throw conflict(
                    "Không thể sửa khoản thu #"
                    + charge.getApartmentFeeId()
                    + " vì đã phát sinh thanh toán"
            );
        }

        // Kiểm tra dữ liệu có bị người khác thay đổi không
        if (!sameAmount(
                charge.getAmountDue(),
                item.expectedAmount())) {

            throw conflict(
                    "Khoản thu #" + charge.getApartmentFeeId()
                    + " đã thay đổi. Vui lòng tải lại dữ liệu."
            );
        }

        setUtilityAmount(charge, money(item.amountDue(), false));
    }

    // 6. Lưu toàn bộ thay đổi
    charges.saveAll(lockedCharges);

    return lockedCharges.size();
}
private boolean sameAmount(BigDecimal a, BigDecimal b) {

    if (a == null || b == null) {
        return a == null && b == null;
    }

    return a.compareTo(b) == 0;
}
}
