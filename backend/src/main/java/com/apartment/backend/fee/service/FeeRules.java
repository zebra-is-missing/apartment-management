package com.apartment.backend.fee.service;
import com.apartment.backend.fee.entity.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
final class FeeRules {
    private FeeRules() {}
    static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static final Set<String> MONTHLY = Set.of("SERVICE", "MANAGEMENT", "PARKING", "ELECTRICITY", "WATER", "INTERNET");
    static final Map<String,String> NAMES = Map.of("SERVICE", "Phí dịch vụ", "MANAGEMENT", "Phí quản lý", "PARKING", "Phí gửi xe", "ELECTRICITY", "Phí điện", "WATER", "Phí nước", "INTERNET", "Phí internet", "DONATION", "Quỹ quyên góp", "OTHER", "Khác");
    static LocalDate today() { return LocalDate.now(ZONE); }
    static boolean provider(String code) { return "ELECTRICITY".equals(code) || "WATER".equals(code) || "INTERNET".equals(code); }
    static boolean area(String code) { return "SERVICE".equals(code) || "MANAGEMENT".equals(code); }
    static YearMonth month(String s) {
        try { if (s == null || !s.matches("[0-9]{4}-(0[1-9]|1[0-2])")) throw new IllegalArgumentException();
            YearMonth m = YearMonth.parse(s); if(m.getYear() < 1900 || m.getYear() > 9998) throw new IllegalArgumentException(); return m;
        } catch (RuntimeException ex) { throw bad("Kỳ thu phải có định dạng YYYY-MM hợp lệ"); }
    }
    static YearMonth billableMonth(String value) {
        YearMonth period = month(value);
        if (!period.isBefore(YearMonth.from(today()))) throw bad("Chưa đến kỳ mở khoản thu");
        return period;
    }
    static boolean zeroProvider(Fee fee, ApartmentFee charge) {
        return provider(fee.getFeeCode()) && charge.getAmountDue() != null && charge.getAmountDue().signum() == 0;
    }
    static void setUtilityAmount(ApartmentFee charge, BigDecimal amount) {
        charge.setAmountDue(amount);
        charge.setPaymentStatus(amount.signum() == 0 ? "PAID" : "UNPAID");
    }
    static BigDecimal money(BigDecimal n, boolean positive) {
        if (n == null || n.signum() < 0 || (positive && n.signum() == 0) || n.compareTo(new BigDecimal("9999999999.99")) > 0 || n.stripTrailingZeros().scale() > 2)
            throw bad("Số tiền không hợp lệ (tối đa 9.999.999.999,99 và 2 chữ số thập phân)");
        return n;
    }
    static String status(Fee fee, List<ApartmentFee> charges) {
        if ("DONATION".equals(fee.getFeeCode())) {
            if (!Boolean.TRUE.equals(fee.getIsActive()) || (fee.getOpenUntil()!=null && today().isAfter(fee.getOpenUntil()))) return "CLOSED";
            if (fee.getOpenFrom()!=null && today().isBefore(fee.getOpenFrom())) return "SCHEDULED";
            return "OPEN";
        }
        if ("MANDATORY".equals(fee.getFeeCategory()) && !charges.isEmpty() && charges.stream().allMatch(c -> "PAID".equals(c.getPaymentStatus()) && c.getAmountDue()!=null)) return "COMPLETED";
        return Boolean.TRUE.equals(fee.getIsActive()) ? "OPEN" : "CLOSED";
    }
    static String paymentStatus(ApartmentFee c) {
        if ("PAID".equals(c.getPaymentStatus()) || "PARTIAL".equals(c.getPaymentStatus())) {
            return c.getPaymentStatus();
        }
        if (c.getDueDate()!=null && today().isAfter(c.getDueDate())) return "OVERDUE";
        return "UNPAID";
    }
    static ResponseStatusException bad(String s) { return new ResponseStatusException(HttpStatus.BAD_REQUEST,s); }
    static ResponseStatusException conflict(String s) { return new ResponseStatusException(HttpStatus.CONFLICT,s); }
    static ResponseStatusException missing(String s) { return new ResponseStatusException(HttpStatus.NOT_FOUND,s); }
}
