package com.apartment.backend.payment.reporting;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class FeeCorrectionService {
    private final NamedParameterJdbcTemplate jdbc;
    private final Clock clock;
    public FeeCorrectionService(NamedParameterJdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc; this.clock = clock;
    }

    // Snapshot before removing live records. A failure rolls back both the audit and correction.
    private static final String CHARGE_JSON = """
        JSON_OBJECT('apartmentFeeId', af.apartment_fee_id, 'apartmentId', af.apartment_id,
            'apartmentNumber', a.apartment_number, 'feeId', af.fee_id, 'feeName', f.fee_name,
            'feeCode', f.fee_code, 'feeCategory', f.fee_category, 'feePeriod', af.fee_period,
            'amountDue', af.amount_due, 'dueDate', af.due_date, 'paymentStatus', af.payment_status,
            'description', af.description, 'createdAt', af.created_at, 'area', af.area_snapshot,
            'motorbikeCount', af.motorbike_snapshot, 'carCount', af.car_snapshot,
            'contributionNo', af.contribution_no)
        """;
    private static final String CHARGE_JOIN = """
        FROM apartment_fees af JOIN fees f ON f.fee_id = af.fee_id
        JOIN apartments a ON a.apartment_id = af.apartment_id
        """;

    @Transactional
    public void cancelPayment(Long id, String reason, boolean refunded, Long actor) {
        reason = validateReason(reason);
        if (!refunded) throw bad("Cần xác nhận đã hoàn tiền trước khi hủy phiếu.");
        Map<String, Object> args = Map.of("id", id);
        var payments = jdbc.queryForList("SELECT * FROM payments WHERE payment_id = :id FOR UPDATE", args);
        if (payments.isEmpty()) throw missing("Phiếu thu không tồn tại hoặc đã bị hủy.");
        var payment = payments.get(0);
        var details = jdbc.queryForList("SELECT apartment_fee_id, amount_paid FROM payment_details WHERE payment_id = :id ORDER BY apartment_fee_id", args);
        if (details.isEmpty()) throw conflict("Phiếu không có chi tiết; cần đối chiếu dữ liệu.");
        var ids = details.stream().map(row -> ((Number) row.get("apartment_fee_id")).longValue()).toList();
        var locked = jdbc.queryForList("SELECT apartment_fee_id, apartment_id, payment_status FROM apartment_fees WHERE apartment_fee_id IN (:ids) ORDER BY apartment_fee_id FOR UPDATE", Map.of("ids", ids));
        BigDecimal refund = decimal(payment.get("total_amount"));
        BigDecimal sum = details.stream().map(row -> decimal(row.get("amount_paid"))).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (locked.size() != ids.size() || refund.signum() <= 0 || refund.compareTo(sum) != 0
                || locked.stream().anyMatch(row -> !"PAID".equals(row.get("payment_status"))
                        || !Objects.equals(((Number) row.get("apartment_id")).longValue(), ((Number) payment.get("apartment_id")).longValue())))
            throw conflict("Phiếu thu có dữ liệu không nhất quán; cần đối chiếu trước khi hủy.");
        String snapshot = jdbc.queryForObject("""
            SELECT JSON_OBJECT('paymentId', p.payment_id, 'apartmentId', p.apartment_id,
                'apartmentNumber', a.apartment_number, 'totalAmount', p.total_amount,
                'paymentMethod', p.payment_method, 'paidAt', p.paid_at, 'receivedBy', p.received_by,
                'collectorName', u.full_name, 'items', (
                    SELECT JSON_ARRAYAGG(JSON_OBJECT('paymentDetailId', pd.payment_detail_id,
                        'amountPaid', pd.amount_paid, 'charge',
            """ + CHARGE_JSON + ")) " + CHARGE_JOIN + """
                    JOIN payment_details pd ON pd.apartment_fee_id = af.apartment_fee_id
                    WHERE pd.payment_id = p.payment_id))
            FROM payments p JOIN apartments a ON a.apartment_id = p.apartment_id
            LEFT JOIN users u ON u.user_id = p.received_by WHERE p.payment_id = :id
            """, args, String.class);
        audit("CANCEL_PAYMENT", id, ((Number) payment.get("apartment_id")).longValue(), reason, actor, refund, snapshot);
        // Preserve the original details in audit; keep the unique active-detail constraint intact.
        jdbc.update("DELETE FROM payment_details WHERE payment_id = :id", args);
        // A donation is an actual contribution, not a debt. Remove just the refunded contribution.
        List<Long> donations = jdbc.queryForList("SELECT af.apartment_fee_id FROM apartment_fees af JOIN fees f ON f.fee_id = af.fee_id WHERE af.apartment_fee_id IN (:ids) AND f.fee_code = 'DONATION'", Map.of("ids", ids), Long.class);
        if (!donations.isEmpty()) jdbc.update("DELETE FROM apartment_fees WHERE apartment_fee_id IN (:ids)", Map.of("ids", donations));
        // Other obligations return to unpaid; overdue is derived from the original due date.
        jdbc.update("UPDATE apartment_fees SET payment_status = 'UNPAID' WHERE apartment_fee_id IN (:ids)", Map.of("ids", ids));
        jdbc.update("DELETE FROM payments WHERE payment_id = :id", args);
    }

    @Transactional
    public void deleteCharge(Long id, String reason, Long actor) {
        reason = validateReason(reason);
        Map<String, Object> args = Map.of("id", id);
        var rows = jdbc.queryForList("SELECT * FROM apartment_fees WHERE apartment_fee_id = :id FOR UPDATE", args);
        if (rows.isEmpty()) throw missing("Không tìm thấy khoản thu hoặc đã xóa.");
        var row = rows.get(0);
        long count = jdbc.queryForObject("SELECT COUNT(*) FROM payment_details WHERE apartment_fee_id = :id", args, Long.class);
        boolean zero = row.get("amount_due") != null && decimal(row.get("amount_due")).signum() == 0;
        if (count > 0)
            throw conflict("Khoản đã phát sinh thanh toán. Hãy hủy phiếu thu và xác nhận hoàn tiền trước.");
        if (!(Set.of("UNPAID", "OVERDUE").contains(row.get("payment_status"))
                || zero && "PAID".equals(row.get("payment_status"))))
            throw conflict("Trạng thái khoản thu không cho phép xóa. Hãy đối chiếu dữ liệu và phiếu thu trước.");
        String snapshot = jdbc.queryForObject("SELECT " + CHARGE_JSON + CHARGE_JOIN + " WHERE af.apartment_fee_id = :id", args, String.class);
        audit("DELETE_CHARGE", id, ((Number) row.get("apartment_id")).longValue(), reason, actor, BigDecimal.ZERO, snapshot);
        jdbc.update("DELETE FROM apartment_fees WHERE apartment_fee_id = :id", args);
    }

    private void audit(String action, Long id, Long apartmentId, String reason, Long actor, BigDecimal refund, String snapshot) {
        String name = jdbc.queryForObject("SELECT username FROM users WHERE user_id = :id", Map.of("id", actor), String.class);
        jdbc.update("""
            INSERT INTO fee_correction_audit(action_type, original_id, apartment_id, reason, actor_id, actor_name,
                corrected_at, refund_amount, snapshot)
            VALUES (:action, :id, :apartment, :reason, :actor, :name, :at, :refund, :snapshot)
            """, Map.of("action", action, "id", id, "apartment", apartmentId, "reason", reason, "actor", actor,
                    "name", name, "at", LocalDateTime.now(clock), "refund", refund, "snapshot", snapshot));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> history(int page) {
        if (page < 0 || page > 1000000) throw bad("Trang không hợp lệ.");
        return jdbc.queryForList("""
            SELECT audit_id AS auditId, action_type AS actionType, original_id AS originalId,
                apartment_id AS apartmentId, reason, actor_name AS actorName, corrected_at AS correctedAt,
                refund_amount AS refundAmount, CAST(snapshot AS CHAR CHARACTER SET utf8mb4) AS snapshot
            FROM fee_correction_audit ORDER BY audit_id DESC LIMIT 50 OFFSET :offset
            """, Map.of("offset", page * 50));
    }
    private static BigDecimal decimal(Object value) { return new BigDecimal(value.toString()); }
    private static String validateReason(String reason) {
        if (reason == null || reason.isBlank() || reason.trim().length() > 1000) throw bad("Lý do phải từ 1 đến 1000 ký tự.");
        return reason.trim();
    }
    private static ResponseStatusException bad(String msg) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg); }
    private static ResponseStatusException conflict(String msg) { return new ResponseStatusException(HttpStatus.CONFLICT, msg); }
    private static ResponseStatusException missing(String msg) { return new ResponseStatusException(HttpStatus.NOT_FOUND, msg); }
}
