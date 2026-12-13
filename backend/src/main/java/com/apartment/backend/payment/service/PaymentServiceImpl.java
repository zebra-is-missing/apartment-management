package com.apartment.backend.payment.service;

import com.apartment.backend.payment.dto.ApartmentFeeResponse;
import com.apartment.backend.payment.dto.PaymentStatisticsResponse;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.fee.entity.Fee;
import com.apartment.backend.fee.repository.FeeRepository;
import com.apartment.backend.payment.reporting.FeeGroup;
import com.apartment.backend.payment.reporting.FeePolicy;
import com.apartment.backend.payment.reporting.PaymentWorkspaceService;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;
import com.apartment.backend.payment.repository.PaymentDetailRepository;
import com.apartment.backend.payment.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.Clock;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PaymentServiceImpl implements PaymentService {

private final ApartmentRepository apartments;
private final ApartmentFeeRepository apartmentFeeRepository;
private final PaymentRepository paymentRepository;
private final PaymentDetailRepository paymentDetailRepository;
private final Clock clock;
private final FeeRepository feeRepository;
private final PaymentWorkspaceService workspace;

public PaymentServiceImpl(
           ApartmentFeeRepository apartmentFeeRepository,
           PaymentRepository paymentRepository,
           PaymentDetailRepository paymentDetailRepository, Clock clock, FeeRepository feeRepository, PaymentWorkspaceService workspace, ApartmentRepository apartments
) {
    this.apartmentFeeRepository = apartmentFeeRepository;
    this.paymentRepository = paymentRepository;
    this.paymentDetailRepository = paymentDetailRepository;
    this.clock = clock;
    this.feeRepository = feeRepository;
    this.workspace = workspace;
    this.apartments = apartments;
}

@Override
@Transactional
public Payment confirmPayment(
           Long apartmentId,
           List<Long> apartmentFeeIds,
           Payment.PaymentMethod paymentMethod,
           Long receivedBy
) {
    return confirmPayment(apartmentId, apartmentFeeIds, paymentMethod, receivedBy, null);
}

@Override
@Transactional
public Payment confirmPayment(Long apartmentId, List<Long> apartmentFeeIds, Payment.PaymentMethod paymentMethod,
                              Long receivedBy, BigDecimal expectedTotal) {
    validatePositiveId(apartmentId, "apartmentId");
    validatePositiveId(receivedBy, "receivedBy");

    if (apartmentFeeIds == null || apartmentFeeIds.isEmpty()) {
           throw new IllegalArgumentException("Vui lòng chọn ít nhất một khoản thu.");
    }

    if (paymentMethod == null) {
           throw new IllegalArgumentException("Vui lòng chọn phương thức thanh toán.");
    }

    Set<Long> uniqueFeeIds = new HashSet<>();

    for (Long apartmentFeeId : apartmentFeeIds) {
           if (apartmentFeeId == null || apartmentFeeId <= 0) {
               throw new IllegalArgumentException(
                       "Mã khoản thu phải lớn hơn 0."
               );
           }

           if (!uniqueFeeIds.add(apartmentFeeId)) {
               throw new IllegalArgumentException(
                       "Danh sách khoản thu bị trùng."
               );
           }
    }

    // Use the same lock order as vehicle registration. Payment inserts also reference the apartment.
    apartments.findForUpdate(apartmentId);
    List<ApartmentFee> apartmentFees =
               apartmentFeeRepository.findAllByIdsForUpdate(apartmentFeeIds);

    if (apartmentFees.size() != apartmentFeeIds.size()) {
           throw new IllegalArgumentException(
                   "Một hoặc nhiều khoản thu không tồn tại."
           );
    }

    Map<Long, ApartmentFee> feeById = apartmentFees.stream()
               .collect(Collectors.toMap(
                       ApartmentFee::getApartmentFeeId,
                       fee -> fee
               ));

    Map<Long, Fee> types = feeRepository.findAllById(apartmentFees.stream().map(ApartmentFee::getFeeId).distinct().toList())
            .stream().collect(Collectors.toMap(Fee::getFeeId, f -> f));
    YearMonth currentPeriod = YearMonth.now(clock);
    for (Long apartmentFeeId : apartmentFeeIds) {
           ApartmentFee apartmentFee = feeById.get(apartmentFeeId);

           if (apartmentFee == null) {
               throw new IllegalArgumentException(
                       "Không tìm thấy khoản thu #" + apartmentFeeId
               );
           }

           if (!apartmentFee.getApartmentId().equals(apartmentId)) {
               throw new IllegalArgumentException(
                       "Khoản thu không thuộc căn hộ đã chọn."
               );
           }

           Fee type = types.get(apartmentFee.getFeeId());
           if (type == null) throw new IllegalArgumentException("Không tìm thấy loại phí.");
           if (type.getFeeCode() != null && Set.of("SERVICE", "MANAGEMENT", "PARKING", "ELECTRICITY", "WATER", "INTERNET", "OTHER").contains(type.getFeeCode())
                   && apartmentFee.getFeePeriod() != null && apartmentFee.getFeePeriod().matches("[0-9]{4}-(0[1-9]|1[0-2])")) {
               YearMonth period = YearMonth.parse(apartmentFee.getFeePeriod());
               if (!canCollectPeriod(type.getFeeCode(), period, currentPeriod)) {
                   throw new IllegalArgumentException("Chưa đến kỳ mở khoản thu");
               }
               if ("PARKING".equals(type.getFeeCode()) && period.equals(currentPeriod) && expectedTotal == null) {
                   throw new IllegalArgumentException("Vui lòng xác nhận số tiền khi thu phí gửi xe kỳ hiện tại.");
               }
           }
           if ("DONATION".equals(type.getFeeCode())) throw new IllegalArgumentException("Vui lòng ghi nhận quỹ này tại màn Thu quỹ.");
           FeePolicy.requireFixedPayment(type.getFeeCategory(), type.getFeeName());
           if (FeePolicy.resolve(FeeGroup.classify(type.getFeeCode(), type.getFeeCategory(), type.getFeeName()), type.getFeeCategory()) != FeePolicy.MANDATORY)
               throw new IllegalArgumentException("Chỉ lập phiếu bắt buộc cho khoản phí bắt buộc.");
           if (!Set.of("UNPAID", "OVERDUE").contains(apartmentFee.getPaymentStatus())) {
    throw new IllegalArgumentException(
        "Khoản thu #" + apartmentFeeId + " không còn đủ điều kiện thanh toán."
    );
}

           if (apartmentFee.getAmountDue() == null
                   || apartmentFee.getAmountDue().compareTo(BigDecimal.ZERO) <= 0) {
               throw new IllegalArgumentException(
                       "Số tiền khoản thu phải lớn hơn 0."
               );
           }
    }

    BigDecimal totalAmount = apartmentFees.stream()
               .map(ApartmentFee::getAmountDue)
               .reduce(BigDecimal.ZERO, BigDecimal::add);

    if (totalAmount.compareTo(new BigDecimal("9999999999.99")) > 0) {
        throw new IllegalArgumentException("Tổng phiếu vượt giới hạn lưu trữ.");
    }
    if (expectedTotal != null && expectedTotal.compareTo(totalAmount) != 0) {
        throw new IllegalArgumentException("Số tiền khoản thu đã thay đổi. Vui lòng tải lại và xác nhận lại phiếu.");
    }
    Payment payment = new Payment();
    payment.setApartmentId(apartmentId);
    payment.setTotalAmount(totalAmount);
    payment.setPaymentMethod(paymentMethod);
    payment.setPaidAt(LocalDateTime.now(clock));
    payment.setReceivedBy(receivedBy);

    Payment savedPayment = paymentRepository.save(payment);

    for (ApartmentFee apartmentFee : apartmentFees) {
           PaymentDetail paymentDetail = new PaymentDetail();

           paymentDetail.setPaymentId(savedPayment.getPaymentId());
           paymentDetail.setApartmentFeeId(apartmentFee.getApartmentFeeId());
           paymentDetail.setAmountPaid(apartmentFee.getAmountDue());

           paymentDetailRepository.save(paymentDetail);

           apartmentFee.setPaymentStatus("PAID");
apartmentFeeRepository.save(apartmentFee);
    }

    return savedPayment;
}

private static boolean canCollectPeriod(String feeCode, YearMonth period, YearMonth currentPeriod) {
    return "PARKING".equals(feeCode) ? !period.isAfter(currentPeriod) : period.isBefore(currentPeriod);
}

@Override
@Transactional(readOnly = true)
public Payment getPaymentById(Long paymentId) {
    validatePositiveId(paymentId, "paymentId");
    return paymentRepository.findActiveById(paymentId)
               .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu thu #" + paymentId));
}

@Override
@Transactional(readOnly = true)
public List<Payment> getPaymentsByApartmentId(Long apartmentId) {
    validatePositiveId(apartmentId, "apartmentId");
    return paymentRepository.findByApartmentIdOrderByPaidAtDesc(apartmentId);
}

@Override
@Transactional(readOnly = true)
public List<Payment> getPaymentsByReceivedBy(Long receivedBy) {
    validatePositiveId(receivedBy, "receivedBy");
    return paymentRepository.findByReceivedByOrderByPaidAtDesc(receivedBy);
}

@Override
@Transactional(readOnly = true)
public List<PaymentDetail> getPaymentDetailsByPaymentId(Long paymentId) {
    validatePositiveId(paymentId, "paymentId");
    paymentRepository.findActiveById(paymentId)
               .orElseThrow(() -> new NoSuchElementException("Không tìm thấy phiếu thu #" + paymentId));
    return paymentDetailRepository.findByPaymentId(paymentId);
}

@Override
@Transactional(readOnly = true)
public List<ApartmentFeeResponse> getApartmentFeesByApartmentId(Long apartmentId) {
    validatePositiveId(apartmentId, "apartmentId");

    return apartmentFeeRepository.findByApartmentId(apartmentId).stream()
               .sorted(Comparator.comparing(ApartmentFee::getDueDate)
                       .thenComparing(ApartmentFee::getFeePeriod))
               .map(this::toApartmentFeeResponse)
               .toList();
}


@Override
@Transactional(readOnly = true)
public PaymentStatisticsResponse getPaymentStatistics() {

    BigDecimal due = BigDecimal.ZERO, collected = BigDecimal.ZERO, outstanding = BigDecimal.ZERO;
    for (Map<String, Object> row : workspace.obligations(null, null, null, null)) {
        if (!"MANDATORY".equals(row.get("requirement"))) continue;
        due = due.add(decimal(row.get("amountDue")));
        collected = collected.add(decimal(row.get("collectedAmount")));
        outstanding = outstanding.add(decimal(row.get("outstandingAmount")));
    }
    return new PaymentStatisticsResponse(due, collected, outstanding);
}


private static BigDecimal decimal(Object value) { return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString()); }

private ApartmentFeeResponse toApartmentFeeResponse(ApartmentFee apartmentFee) {
    return new ApartmentFeeResponse(
               apartmentFee.getApartmentFeeId(),
               apartmentFee.getApartmentId(),
               apartmentFee.getFeeId(),
               apartmentFee.getFeePeriod(),
               apartmentFee.getAmountDue(),
               apartmentFee.getDueDate(),
               apartmentFee.getPaymentStatus()
    );
}

private void validatePositiveId(Long id, String fieldName) {
    if (id == null || id <= 0) {
           throw new IllegalArgumentException(fieldName + " phải là mã hợp lệ lớn hơn 0.");
    }
}
}
