package com.apartment.backend.payment.reporting;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class PaymentWorkspaceService {
    private final NamedParameterJdbcTemplate jdbc;
    public PaymentWorkspaceService(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    private static final String BASE = """
        FROM apartment_fees af JOIN apartments a ON a.apartment_id = af.apartment_id
        JOIN fees f ON f.fee_id = af.fee_id
        LEFT JOIN payment_details pd ON pd.apartment_fee_id = af.apartment_fee_id
        LEFT JOIN payments p ON p.payment_id = pd.payment_id
        LEFT JOIN users u ON u.user_id = p.received_by
        """;
    private static final String FIELDS = """
        af.apartment_fee_id AS apartmentFeeId, af.apartment_id AS apartmentId,
        a.apartment_number AS apartmentNumber, af.fee_id AS feeId,
        CASE
            WHEN f.fee_code = 'PARKING' AND af.motorbike_snapshot > 0 AND af.car_snapshot = 0 THEN 'Phí xe máy'
            WHEN f.fee_code = 'PARKING' AND af.car_snapshot > 0 AND af.motorbike_snapshot = 0 THEN 'Phí ô tô'
            ELSE f.fee_name END AS feeName,
        f.fee_category AS feeCategory, f.fee_code AS feeCode, af.fee_period AS feePeriod, af.amount_due AS amountDue,
        af.due_date AS dueDate, af.payment_status AS paymentStatus,
        af.motorbike_snapshot AS motorbikeSnapshot, af.car_snapshot AS carSnapshot,
        p.payment_id AS paymentId, p.payment_method AS paymentMethod, p.paid_at AS paidAt,
        p.received_by AS receivedBy, u.full_name AS collectorName, p.total_amount AS receiptTotal,
        pd.amount_paid AS amountPaid
        """;

    public Map<String, Object> options(boolean excludeFunds) {
        List<Map<String, Object>> fees = jdbc.queryForList(
            "SELECT f.fee_id AS id, f.fee_name AS label, f.fee_category AS category, f.fee_code AS feeCode FROM fees f"
                + " ORDER BY f.fee_name", Map.of());
        fees.forEach(f -> {
            FeeGroup group = FeeGroup.classify((String) f.get("feeCode"), (String) f.get("category"), (String) f.get("label"));
            f.put("group", group.name());
            f.put("requirement", FeePolicy.resolve(group, (String) f.get("category")).name());
        });
        List<Object> fundIds = excludeFunds ? fees.stream()
            .filter(f -> FeeGroup.CONTRIBUTION.name().equals(f.get("group"))).map(f -> f.get("id")).toList() : List.of();
        String periodFilter = fundIds.isEmpty() ? "" : " WHERE fee_id NOT IN (:fundIds)";
        Map<String, ?> periodParams = fundIds.isEmpty() ? Map.of() : Map.of("fundIds", fundIds);
        return Map.of(
            "apartments", jdbc.queryForList("SELECT apartment_id AS id, apartment_number AS label FROM apartments ORDER BY apartment_number", Map.of()),
            "collectors", jdbc.queryForList("SELECT user_id AS id, full_name AS label FROM users WHERE status = 'ACTIVE' ORDER BY full_name", Map.of()),
            "fees", excludeFunds ? fees.stream().filter(f -> !FeeGroup.CONTRIBUTION.name().equals(f.get("group"))).toList() : fees,
            "groups", Arrays.stream(FeeGroup.values()).filter(g -> !excludeFunds || g != FeeGroup.CONTRIBUTION)
                .map(g -> Map.of("id", g.name(), "label", g.label)).toList(),
            "periods", jdbc.queryForList("SELECT DISTINCT fee_period AS id, fee_period AS label FROM apartment_fees"
                + periodFilter + " ORDER BY fee_period DESC", periodParams)
        );
    }

    private List<Map<String, Object>> rows(Long apartmentId, Long receivedBy, String group, Long feeId, String period, ReportingPeriod range, boolean history, boolean receivedBasis) {
        StringBuilder sql = new StringBuilder("SELECT " + FIELDS + BASE + " WHERE 1=1");
        MapSqlParameterSource args = new MapSqlParameterSource();
        if (apartmentId != null) { positive(apartmentId); sql.append(" AND af.apartment_id = :apartmentId"); args.addValue("apartmentId", apartmentId); }
        if (receivedBy != null) { positive(receivedBy); sql.append(" AND p.received_by = :receivedBy"); args.addValue("receivedBy", receivedBy); }
        if (feeId != null) { positive(feeId); sql.append(" AND af.fee_id = :feeId"); args.addValue("feeId", feeId); }
        if (period != null && !period.isBlank()) { sql.append(" AND af.fee_period = :period"); args.addValue("period", period); }
        if (range != null && receivedBasis) {
            sql.append(" AND p.paid_at >= :start AND p.paid_at < :end");
            args.addValue("start", range.from()).addValue("end", range.to());
        } else if (range != null) {
            sql.append("""
                 AND (CASE WHEN af.fee_period REGEXP '^[0-9]{4}-(0[1-9]|1[0-2])$'
                      THEN CAST(CONCAT(af.fee_period, '-01') AS DATE) ELSE af.due_date END) >= :start
                 AND (CASE WHEN af.fee_period REGEXP '^[0-9]{4}-(0[1-9]|1[0-2])$'
                      THEN CAST(CONCAT(af.fee_period, '-01') AS DATE) ELSE af.due_date END) < :end
                """);
            args.addValue("start", range.from()).addValue("end", range.to());
        }
        if (history) sql.append(" AND p.payment_id IS NOT NULL");
        sql.append(" ORDER BY p.paid_at DESC, p.payment_id DESC, af.apartment_id, af.apartment_fee_id");
        FeeGroup selected = group == null || group.isBlank() ? null : FeeGroup.valueOf(group);
        List<Map<String, Object>> data = jdbc.queryForList(sql.toString(), args);
        data.forEach(PaymentWorkspaceService::enrich);
        if (selected != null) data.removeIf(row -> !selected.name().equals(row.get("feeGroup")));
        return data;
    }

    public Map<String, Object> receipt(Long id) {
        positive(id);
        List<Map<String, Object>> lines = jdbc.queryForList("SELECT " + FIELDS + BASE + " WHERE p.payment_id = :id ORDER BY af.apartment_fee_id", Map.of("id", id));
        if (lines.isEmpty()) throw new NoSuchElementException("Không tìm thấy phiếu thu.");
        lines.forEach(PaymentWorkspaceService::enrich);
        Map<String, Object> result = new LinkedHashMap<>(lines.get(0));
        result.put("items", lines);
        return result;
    }

    private static void positive(Long id) { if (id <= 0) throw new IllegalArgumentException("Mã phải là số nguyên dương."); }

    public List<Map<String, Object>> obligations(Long apartmentId, String group, Long feeId, String period) {
        return rows(apartmentId, null, group, feeId, period, null, false, false);
    }

    public Map<String, Object> history(Long apartmentId, Long receivedBy, String group, Long feeId, String period, int page, int size) {
        if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Trang không hợp lệ.");
        List<Map<String, Object>> lines = rows(apartmentId, receivedBy, group, feeId, period, null, true, false);
        Map<Object, Map<String, Object>> receipts = new LinkedHashMap<>();
        for (Map<String, Object> line : lines) {
            Map<String, Object> receipt = receipts.computeIfAbsent(line.get("paymentId"), id -> {
                Map<String, Object> item = new LinkedHashMap<>();
                for (String key : List.of("paymentId", "apartmentId", "apartmentNumber", "receivedBy", "collectorName", "paidAt", "paymentMethod", "receiptTotal")) item.put(key, line.get(key));
                item.put("matchedAmount", BigDecimal.ZERO);
                item.put("items", new ArrayList<Map<String, Object>>());
                return item;
            });
            receipt.put("matchedAmount", ((BigDecimal) receipt.get("matchedAmount")).add(money(line.get("amountPaid"))));
            @SuppressWarnings("unchecked") List<Map<String, Object>> items = (List<Map<String, Object>>) receipt.get("items");
            items.add(line);
        }
        List<Map<String, Object>> all = new ArrayList<>(receipts.values());
        int start = (int) Math.min((long) page * size, all.size());
        return Map.of("items", all.subList(start, Math.min(start + size, all.size())), "total", all.size(), "page", page, "size", size);
    }

    static BigDecimal money(Object value) { return value == null ? BigDecimal.ZERO : new BigDecimal(value.toString()); }

    static void enrich(Map<String, Object> row) {
        FeeGroup group = FeeGroup.classify((String) row.get("feeCode"), (String) row.get("feeCategory"), (String) row.get("feeName"));
        FeePolicy policy = FeePolicy.resolve(group, (String) row.get("feeCategory"));
        row.put("feeGroup", group.name()); row.put("requirement", policy.name());
        boolean paid = "PAID".equals(row.get("paymentStatus"));
        BigDecimal collected = paid ? money(row.get("amountPaid")) : BigDecimal.ZERO;
        // Preserve legacy PAID balances, but never invent a voluntary contribution amount.
        if (paid && row.get("amountPaid") == null && policy == FeePolicy.MANDATORY) collected = money(row.get("amountDue"));
        BigDecimal debt = policy == FeePolicy.MANDATORY ? money(row.get("amountDue")).subtract(collected).max(BigDecimal.ZERO) : BigDecimal.ZERO;
        row.put("collectedAmount", collected); row.put("outstandingAmount", debt);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        LocalDate due = row.get("dueDate") == null ? null : LocalDate.parse(row.get("dueDate").toString().substring(0, 10));
        boolean overdue = policy == FeePolicy.MANDATORY && debt.signum() > 0 && due != null && due.isBefore(today);
        row.put("overdue", overdue); row.put("overdueDays", overdue ? ChronoUnit.DAYS.between(due, today) : 0L);
    }

    private static Map<String, Object> totals(String id, String label, List<Map<String, Object>> lines) {
        BigDecimal due = BigDecimal.ZERO, collected = BigDecimal.ZERO, outstanding = BigDecimal.ZERO;
        Set<Object> participants = new HashSet<>(), invited = new HashSet<>();
        BigDecimal voluntary = BigDecimal.ZERO, unclassified = BigDecimal.ZERO;
        for (Map<String, Object> line : lines) {
            if ("VOLUNTARY".equals(line.get("requirement"))) {
                invited.add(line.get("apartmentId"));
                voluntary = voluntary.add(money(line.get("collectedAmount")));
                if (money(line.get("collectedAmount")).signum() > 0) participants.add(line.get("apartmentId"));
            } else if ("MANDATORY".equals(line.get("requirement"))) {
                due = due.add(money(line.get("amountDue")));
                collected = collected.add(money(line.get("collectedAmount")));
                outstanding = outstanding.add(money(line.get("outstandingAmount")));
            } else unclassified = unclassified.add(money(line.get("collectedAmount")));
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", id); result.put("label", label); result.put("due", due); result.put("collected", collected);
        result.put("outstanding", outstanding); result.put("contributions", voluntary); result.put("unclassified", unclassified);
        result.put("participants", participants.size()); result.put("invited", invited.size());
        return result;
    }

    public List<Map<String, Object>> historyLines(Long apartmentId, Long receivedBy, String group, Long feeId, String period) {
        return rows(apartmentId, receivedBy, group, feeId, period, null, true, false);
    }

    public Map<String, Object> reconcile(List<Long> ids) {
        if (ids == null || ids.isEmpty() || ids.size() > 100 || new HashSet<>(ids).size() != ids.size()) throw new IllegalArgumentException("Danh sách khoản thu không hợp lệ.");
        ids.forEach(PaymentWorkspaceService::positive);
        List<Map<String, Object>> lines = jdbc.queryForList("SELECT " + FIELDS + BASE + " WHERE af.apartment_fee_id IN (:ids)", Map.of("ids", ids));
        lines.forEach(PaymentWorkspaceService::enrich);
        Set<Object> receipts = new HashSet<>();
        int paid = 0;
        for (Map<String, Object> line : lines) if (line.get("paymentId") != null && "PAID".equals(line.get("paymentStatus"))) { paid++; receipts.add(line.get("paymentId")); }
        if (paid == ids.size() && receipts.size() == 1) return Map.of("status", "RECORDED", "receipt", receipt(((Number) receipts.iterator().next()).longValue()));
        return Map.of("status", paid == 0 ? "NOT_FOUND" : "NEEDS_REVIEW", "items", lines);
    }

    public Map<String, Object> statistics(ReportingPeriod period) { return statistics(period, "DUE"); }

    public Map<String, Object> statistics(ReportingPeriod period, String basis) {
        if (!List.of("DUE", "RECEIVED").contains(basis)) throw new IllegalArgumentException("Cơ sở thống kê không hợp lệ.");
        List<Map<String, Object>> lines = rows(null, null, null, null, null, period, "RECEIVED".equals(basis), "RECEIVED".equals(basis));
        Map<String, Object> overall = totals("ALL", "Phí bắt buộc", lines);
        List<Map<String, Object>> groups = Arrays.stream(FeeGroup.values())
            .filter(g -> g != FeeGroup.OTHER || lines.stream().anyMatch(r -> g.name().equals(r.get("feeGroup"))))
            .map(g -> totals(g.name(), g.label, lines.stream().filter(r -> g.name().equals(r.get("feeGroup"))).toList())).toList();
        BigDecimal cash = BigDecimal.ZERO, bank = BigDecimal.ZERO, actual = BigDecimal.ZERO;
        for (Map<String, Object> line : lines) {
            BigDecimal value = money(line.get("collectedAmount"));
            actual = actual.add(value);
            if ("CASH".equals(line.get("paymentMethod"))) cash = cash.add(value);
            if ("BANK_TRANSFER".equals(line.get("paymentMethod"))) bank = bank.add(value);
        }
        return Map.of("overall", overall, "groups", groups, "totalCollected", actual,
            "methods", List.of(Map.of("label", "Tiền mặt", "amount", cash), Map.of("label", "Chuyển khoản", "amount", bank), Map.of("label", "Chưa xác định", "amount", actual.subtract(cash).subtract(bank))),
            "basis", basis, "from", period.from(), "toExclusive", period.to());
    }
}
