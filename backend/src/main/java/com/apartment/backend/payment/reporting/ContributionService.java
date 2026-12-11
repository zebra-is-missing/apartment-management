package com.apartment.backend.payment.reporting;

import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;

import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.payment.repository.PaymentRepository;
import com.apartment.backend.payment.repository.PaymentDetailRepository;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.Clock;
import java.util.*;

@Service
public class ContributionService {
    private final ApartmentFeeRepository fees;
    private final PaymentRepository payments;
    private final PaymentDetailRepository details;
    private final NamedParameterJdbcTemplate jdbc;
    private final Clock clock;
    public ContributionService(ApartmentFeeRepository fees, PaymentRepository payments, PaymentDetailRepository details, NamedParameterJdbcTemplate jdbc, Clock clock) {
        this.fees = fees; this.payments = payments; this.details = details; this.jdbc = jdbc; this.clock = clock;
    }

    @Transactional
    public Map<String, Object> record(ContributionRequest request, Long collectorId) {
        List<Long> ids = request.items().stream().map(ContributionRequest.Item::apartmentFeeId).sorted().toList();
        if (new HashSet<>(ids).size() != ids.size()) throw new IllegalArgumentException("Khoản đóng góp bị trùng.");
        List<ApartmentFee> obligations = fees.findAllByIdsForUpdate(ids);
        if (obligations.size() != ids.size()) throw new IllegalArgumentException("Không tìm thấy khoản đóng góp.");
        Map<Long, BigDecimal> amounts = new HashMap<>();
        request.items().forEach(item -> amounts.put(item.apartmentFeeId(), item.amount()));
        Map<Long, Map<String, Object>> typesById = new HashMap<>();
        List<Long> feeIds = obligations.stream().map(ApartmentFee::getFeeId).distinct().toList();
        if (feeIds.isEmpty()) throw new IllegalArgumentException("Không có khoản đóng góp.");
        for (Map<String, Object> type : jdbc.queryForList(
                "SELECT fee_id, fee_name, fee_category, fee_code FROM fees WHERE fee_id IN (:ids)", Map.of("ids", feeIds))) {
            typesById.put(((Number) type.get("fee_id")).longValue(), type);
        }
        BigDecimal total = BigDecimal.ZERO;
        for (ApartmentFee obligation : obligations) {
            if (!request.apartmentId().equals(obligation.getApartmentId())) throw new IllegalArgumentException("Các khoản phải thuộc cùng một căn hộ.");
            if (!"UNPAID".equals(obligation.getPaymentStatus())) throw new IllegalArgumentException("Khoản này đã được ghi nhận. Vui lòng tra cứu phiếu thu.");
            Map<String, Object> type = typesById.get(obligation.getFeeId());
            if (type == null) throw new IllegalArgumentException("Không tìm thấy loại phí.");
            if ("DONATION".equals(type.get("fee_code"))) throw new IllegalArgumentException("Vui lòng ghi nhận quỹ này tại màn Thu quỹ.");
            FeeGroup group = FeeGroup.classify((String) type.get("fee_code"), (String) type.get("fee_category"), (String) type.get("fee_name"));
            if (FeePolicy.resolve(group, (String) type.get("fee_category")) != FeePolicy.VOLUNTARY) throw new IllegalArgumentException("Chỉ ghi nhận số tiền tùy chọn cho khoản tự nguyện.");
            BigDecimal amount = amounts.get(obligation.getApartmentFeeId());
            if (amount == null || amount.signum() <= 0 || amount.scale() > 2 || amount.compareTo(new BigDecimal("9999999999.99")) > 0) throw new IllegalArgumentException("Số tiền đóng góp phải lớn hơn 0 và tối đa hai chữ số thập phân.");
            total = total.add(amount);
        }
        if (total.compareTo(new BigDecimal("9999999999.99")) > 0) throw new IllegalArgumentException("Tổng phiếu vượt giới hạn lưu trữ.");
        Payment payment = new Payment();
        payment.setApartmentId(request.apartmentId()); payment.setReceivedBy(collectorId);
        payment.setPaymentMethod(request.paymentMethod()); payment.setPaidAt(LocalDateTime.now(clock)); payment.setTotalAmount(total);
        Payment saved = payments.save(payment);
        for (ApartmentFee obligation : obligations) {
            PaymentDetail detail = new PaymentDetail(); detail.setPaymentId(saved.getPaymentId());
            detail.setApartmentFeeId(obligation.getApartmentFeeId()); detail.setAmountPaid(amounts.get(obligation.getApartmentFeeId())); details.save(detail);
            obligation.setPaymentStatus("PAID");fees.save(obligation);
        }
        return Map.of("paymentId", saved.getPaymentId(), "totalAmount", total);
    }
}
