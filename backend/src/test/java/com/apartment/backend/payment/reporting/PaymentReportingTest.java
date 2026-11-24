package com.apartment.backend.payment.reporting;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PaymentReportingTest {
    @Test void periodBoundariesAndValidation() {
        assertEquals(LocalDate.of(2027, 1, 1), ReportingPeriod.of("QUARTER", 2026, 1, 4).to());
        assertEquals(LocalDate.of(2024, 3, 1), ReportingPeriod.of("MONTH", 2024, 2, 1).to());
        assertEquals(LocalDate.of(2027, 1, 1), ReportingPeriod.of("YEAR", 2026, 1, 1).to());
        assertThrows(IllegalArgumentException.class, () -> ReportingPeriod.of("MONTH", 2026, 13, 1));
        assertThrows(IllegalArgumentException.class, () -> ReportingPeriod.of("QUARTER", 2026, 1, 0));
    }

    @Test void classifiesAllSevenGroupsWithoutMixingMandatoryWithFeeType() {
        String[] names = {"Phí dịch vụ chung cư", "Phí quản lý chung cư", "Quỹ vì người nghèo", "Phí gửi xe ô tô", "Phí điện", "Phí nước", "Phí Internet"};
        FeeGroup[] expected = {FeeGroup.SERVICE, FeeGroup.MANAGEMENT, FeeGroup.CONTRIBUTION, FeeGroup.PARKING, FeeGroup.ELECTRICITY, FeeGroup.WATER, FeeGroup.INTERNET};
        for (int i = 0; i < names.length; i++) assertEquals(expected[i], FeeGroup.classify("MANDATORY", names[i]));
        assertEquals(FeeGroup.CONTRIBUTION, FeeGroup.classify("VOLUNTARY", "Ủng hộ cộng đồng"));
        assertEquals(FeeGroup.WATER, FeeGroup.classify("WATER", "Đồng hồ tháng này"));
        assertEquals(FeeGroup.OTHER, FeeGroup.classify(null, "Khoản chưa phân loại"));
    }

    private Map<String, Object> line(long id, String group, String status, String method, String amount) {
        Map<String, Object> row = new HashMap<>();
        row.put("apartmentFeeId", id); row.put("apartmentId", 131L); row.put("apartmentNumber", "A101");
        row.put("feeCategory", group); row.put("feeName", "Khoản phí"); row.put("feePeriod", "2026-11");
        row.put("amountDue", new BigDecimal(amount)); row.put("paymentStatus", status);
        row.put("paymentId", "PAID".equals(status) ? 2001L : null);
        row.put("paymentMethod", method); row.put("receivedBy", 66L); row.put("collectorName", "Người thu");
        row.put("paidAt", "2026-11-10"); row.put("receiptTotal", new BigDecimal("400000"));
        row.put("amountPaid", "PAID".equals(status) ? new BigDecimal(amount) : null);
        return row;
    }

    @Test void totalsDoNotDuplicateMixedFeeReceiptsAndPreserveDecimals() {
        NamedParameterJdbcTemplate jdbc = mock(NamedParameterJdbcTemplate.class);
        when(jdbc.queryForList(anyString(), any(MapSqlParameterSource.class))).thenAnswer(call -> new ArrayList<>(List.of(
            line(1, "MANAGEMENT", "PAID", "CASH", "300000"),
            line(2, "PARKING", "PAID", "CASH", "100000"),
            line(3, "WATER", "UNPAID", null, "250000.50"))));
        PaymentWorkspaceService service = new PaymentWorkspaceService(jdbc);
        Map<String, Object> report = service.statistics(ReportingPeriod.of("MONTH", 2026, 11, 4));
        Map<?, ?> overall = (Map<?, ?>) report.get("overall");
        assertEquals(0, new BigDecimal("650000.50").compareTo((BigDecimal) overall.get("due")));
        assertEquals(0, new BigDecimal("400000").compareTo((BigDecimal) overall.get("collected")));
        assertEquals(0, new BigDecimal("250000.50").compareTo((BigDecimal) overall.get("outstanding")));
        assertEquals(7, ((List<?>) report.get("groups")).size());
        Map<String, Object> history = service.history(null, null, "PARKING", null, null, 0, 20);
        List<?> items = (List<?>) history.get("items");
        assertEquals(1, items.size());
        Map<?, ?> receipt = (Map<?, ?>) items.get(0);
        assertEquals(new BigDecimal("100000"), receipt.get("matchedAmount"));
        assertEquals(new BigDecimal("400000"), receipt.get("receiptTotal"));
    }
}
