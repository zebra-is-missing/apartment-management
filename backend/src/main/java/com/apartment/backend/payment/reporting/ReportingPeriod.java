package com.apartment.backend.payment.reporting;

import java.time.LocalDate;

public record ReportingPeriod(LocalDate from, LocalDate to) {
    public static ReportingPeriod of(String granularity, int year, int month, int quarter) {
        if (year < 1900 || year > 9998) throw new IllegalArgumentException("Năm phải từ 1900 đến 9998.");
        return switch (granularity) {
            case "MONTH" -> {
                if (month < 1 || month > 12) throw new IllegalArgumentException("Tháng phải từ 1 đến 12.");
                LocalDate start = LocalDate.of(year, month, 1);
                yield new ReportingPeriod(start, start.plusMonths(1));
            }
            case "QUARTER" -> {
                if (quarter < 1 || quarter > 4) throw new IllegalArgumentException("Quý phải từ 1 đến 4.");
                LocalDate start = LocalDate.of(year, (quarter - 1) * 3 + 1, 1);
                yield new ReportingPeriod(start, start.plusMonths(3));
            }
            case "YEAR" -> new ReportingPeriod(LocalDate.of(year, 1, 1), LocalDate.of(year + 1, 1, 1));
            default -> throw new IllegalArgumentException("Khoảng thống kê phải là MONTH, QUARTER hoặc YEAR.");
        };
    }
}
