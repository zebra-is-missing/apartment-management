package com.apartment.backend.payment.reporting;

import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.fee.entity.Fee;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;
import com.apartment.backend.fee.repository.FeeRepository;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.payment.repository.PaymentRepository;
import com.apartment.backend.payment.repository.PaymentDetailRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class FundCollectionService {
    private final Clock clock;
    private static final BigDecimal MAX = new BigDecimal("9999999999.99");
    private final FeeRepository fees;
    private final ApartmentFeeRepository charges;
    private final ApartmentRepository apartments;
    private final PaymentRepository payments;
    private final PaymentDetailRepository details;
    private final NamedParameterJdbcTemplate jdbc;

    public FundCollectionService(FeeRepository fees, ApartmentFeeRepository charges,
            ApartmentRepository apartments, PaymentRepository payments,
            PaymentDetailRepository details, NamedParameterJdbcTemplate jdbc, Clock clock) {
        this.fees = fees; this.charges = charges; this.apartments = apartments;
        this.payments = payments; this.details = details; this.jdbc = jdbc; this.clock = clock;
    }

    public record Household(Long apartmentId, String apartmentNumber, String headName,
                            BigDecimal collectedAmount, Long paymentId, String status) {}
    public record Ledger(Long feeId, String feeName, String status, List<Household> households) {}
    public record Receipt(Long apartmentId, Long paymentId, BigDecimal amount) {}
    public record Result(List<Receipt> receipts, BigDecimal totalAmount) {}

    @Transactional(readOnly = true)
    public Ledger households(Long feeId) {
        Fee fee = donation(fees.findById(feeId));
        LocalDate today = LocalDate.now(clock);
        List<Household> rows = jdbc.query("""
            SELECT a.apartment_id, a.apartment_number,
              (SELECT r.full_name FROM apartment_residents ar
                JOIN residents r ON r.resident_id = ar.resident_id
                WHERE ar.apartment_id = a.apartment_id AND ar.is_head_of_household = 1
                  AND ar.move_in_date <= :today AND (ar.move_out_date IS NULL OR ar.move_out_date > :today)
                ORDER BY ar.move_in_date DESC, ar.id DESC LIMIT 1) AS head_name,
              COALESCE(t.collected, 0) AS collected, t.payment_id,
              COALESCE(t.charge_count, 0) AS charge_count,
              COALESCE(t.paid_count, 0) AS paid_count,
              COALESCE(t.unpaid_count, 0) AS unpaid_count,
              COALESCE(t.detail_count, 0) AS detail_count
            FROM apartments a LEFT JOIN (
              SELECT af.apartment_id, COUNT(*) AS charge_count,
                SUM(CASE WHEN af.payment_status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
                SUM(CASE WHEN af.payment_status = 'UNPAID' THEN 1 ELSE 0 END) AS unpaid_count,
                COUNT(pd.payment_detail_id) AS detail_count,
                SUM(CASE WHEN af.payment_status = 'PAID' THEN pd.amount_paid ELSE 0 END) AS collected,
                MAX(CASE WHEN af.payment_status = 'PAID' THEN pd.payment_id END) AS payment_id
              FROM apartment_fees af LEFT JOIN payment_details pd ON pd.apartment_fee_id = af.apartment_fee_id
              WHERE af.fee_id = :feeId GROUP BY af.apartment_id
            ) t ON t.apartment_id = a.apartment_id
            ORDER BY a.apartment_number, a.apartment_id
            """, Map.of("feeId", feeId, "today", today), (rs, n) -> {
                int count = rs.getInt("charge_count"), paid = rs.getInt("paid_count"),
                    unpaid = rs.getInt("unpaid_count"), detailCount = rs.getInt("detail_count");
                String state = count == 0 ? "NOT_CONTRIBUTED"
                        : paid == count && detailCount == count && rs.getBigDecimal("collected").signum() > 0 ? "CONTRIBUTED"
                        : count == 1 && unpaid == 1 && detailCount == 0 ? "PENDING"
                        : "REVIEW";
                return new Household(rs.getLong("apartment_id"), rs.getString("apartment_number"),
                        rs.getString("head_name"), rs.getBigDecimal("collected"),
                        rs.getObject("payment_id", Long.class), state);
            });
        return new Ledger(feeId, fee.getFeeName(), status(fee, today), rows);
    }

    // All receipts in a batch are committed together; no partially saved batch.
    @Transactional
    public Result collect(FundCollectionRequest request, Long collectorId) {
        if (collectorId == null || collectorId <= 0) throw error(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        // The same fee lock is also used by FeeService when closing a fund.
        Fee fee = donation(fees.findForUpdate(request.feeId()));
        LocalDateTime now = LocalDateTime.now(clock);
        if (!"OPEN".equals(status(fee, now.toLocalDate()))) throw conflict("Quỹ chưa mở hoặc đã đóng.");
        if (request.items() == null || request.items().isEmpty() || request.items().size() > 100 || request.paymentMethod() == null)
            throw error(HttpStatus.BAD_REQUEST, "Mỗi lần lưu từ 1 đến 100 hộ và cần phương thức thanh toán.");
        Set<Long> seen = new HashSet<>();
        for (var item : request.items()) {
            if (item == null || item.apartmentId() == null || item.apartmentId() <= 0 || !seen.add(item.apartmentId()))
                throw error(HttpStatus.BAD_REQUEST, "Căn hộ không hợp lệ hoặc bị trùng.");
            BigDecimal amount = item.amount();
            if (amount == null || amount.signum() <= 0 || amount.scale() > 2 || amount.compareTo(MAX) > 0)
                throw error(HttpStatus.BAD_REQUEST, "Số tiền phải dương, tối đa 2 chữ số thập phân và không vượt 9.999.999.999,99.");
        }
        // Lock existing charges so the previous payment flow cannot pay the same record concurrently.
        Map<Long, List<ApartmentFee>> existing = charges.findForFundAndApartmentsForUpdate(fee.getFeeId(), seen)
                .stream().collect(Collectors.groupingBy(ApartmentFee::getApartmentId));
        List<Receipt> receipts = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (var item : request.items().stream().sorted(Comparator.comparing(FundCollectionRequest.Item::apartmentId)).toList()) {
            if (!apartments.existsById(item.apartmentId())) throw error(HttpStatus.NOT_FOUND, "Không tìm thấy căn hộ #" + item.apartmentId());
            List<ApartmentFee> previous = existing.getOrDefault(item.apartmentId(), List.of());
            // Under the fund lock, compare the ledger snapshot to prevent stale/retried submissions.
            var current = jdbc.queryForMap("""
                SELECT COALESCE(SUM(pd.amount_paid), 0) AS collected, MAX(pd.payment_id) AS last_id
                FROM payment_details pd JOIN apartment_fees af ON af.apartment_fee_id = pd.apartment_fee_id
                WHERE af.fee_id = :feeId AND af.apartment_id = :apartmentId AND af.payment_status = 'PAID'
                """, Map.of("feeId", fee.getFeeId(), "apartmentId", item.apartmentId()));
            BigDecimal collected = new BigDecimal(current.get("collected").toString());
            Long lastId = current.get("last_id") == null ? null : ((Number) current.get("last_id")).longValue();
            if (item.expectedCollected() == null || collected.compareTo(item.expectedCollected()) != 0
                    || !Objects.equals(lastId, item.expectedLastPaymentId()))
                throw conflict("Sổ quỹ đã thay đổi. Vui lòng tải lại và đối chiếu trước khi ghi nhận.");
            List<ApartmentFee> pending = previous.stream().filter(c -> "UNPAID".equals(c.getPaymentStatus())).toList();
            for (ApartmentFee c : previous) {
                boolean hasDetail = details.existsByApartmentFeeId(c.getApartmentFeeId());
                if (!("PAID".equals(c.getPaymentStatus()) && hasDetail || "UNPAID".equals(c.getPaymentStatus()) && !hasDetail))
                    throw conflict("Dữ liệu cũ cần đối chiếu trước khi thu quỹ.");
            }
            if (pending.size() > 1 || !pending.isEmpty() && previous.size() > 1)
                throw conflict("Dữ liệu cũ cần đối chiếu trước khi thu quỹ.");
            ApartmentFee charge;
            if (pending.size() == 1) {
                charge = pending.get(0);
            } else {
                charge = new ApartmentFee();
                charge.setApartmentId(item.apartmentId()); charge.setFeeId(fee.getFeeId());
                charge.setFeePeriod(YearMonth.from(now).toString());
                charge.setContributionNo(Math.addExact(previous.stream().mapToInt(ApartmentFee::getContributionNo).max().orElse(0), 1));
                charge.setDueDate(fee.getOpenUntil() == null ? now.toLocalDate() : fee.getOpenUntil());
                charge.setCreatedAt(now);
            }
            charge.setAmountDue(item.amount());
            charge.setPaymentStatus("PAID");
            charge = charges.save(charge);
            Payment payment = new Payment();
            payment.setApartmentId(item.apartmentId()); payment.setReceivedBy(collectorId);
            payment.setTotalAmount(item.amount()); payment.setPaymentMethod(request.paymentMethod()); payment.setPaidAt(now);
            payment = payments.save(payment);
            PaymentDetail detail = new PaymentDetail(); detail.setPaymentId(payment.getPaymentId());
            detail.setApartmentFeeId(charge.getApartmentFeeId()); detail.setAmountPaid(item.amount());
            details.save(detail);
            receipts.add(new Receipt(item.apartmentId(), payment.getPaymentId(), item.amount()));
            total = total.add(item.amount());
        }
        return new Result(receipts, total);
    }

    private static Fee donation(Optional<Fee> found) {
        Fee fee = found.orElseThrow(() -> error(HttpStatus.NOT_FOUND, "Không tìm thấy quỹ."));
        if (FeeGroup.classify(fee.getFeeCode(), fee.getFeeCategory(), fee.getFeeName()) != FeeGroup.CONTRIBUTION)
            throw error(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ quỹ quyên góp tự nguyện.");
        return fee;
    }
    private static String status(Fee fee, LocalDate today) {
        if (!Boolean.TRUE.equals(fee.getIsActive()) || (fee.getOpenUntil() != null && today.isAfter(fee.getOpenUntil()))) return "CLOSED";
        if (fee.getOpenFrom() != null && today.isBefore(fee.getOpenFrom())) return "SCHEDULED";
        return "OPEN";
    }
    private static ResponseStatusException conflict(String message) { return error(HttpStatus.CONFLICT, message); }
    private static ResponseStatusException error(HttpStatus status, String message) { return new ResponseStatusException(status, message); }
}
