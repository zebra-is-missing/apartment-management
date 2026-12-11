package com.apartment.backend.payment.reporting;

import java.text.Normalizer;
import java.util.Locale;

public enum FeeGroup {
    SERVICE("Phí dịch vụ chung cư"), MANAGEMENT("Phí quản lý chung cư"),
    CONTRIBUTION("Các khoản đóng góp"), PARKING("Phí gửi xe ở chung cư"),
    ELECTRICITY("Phí điện"), WATER("Phí nước"), INTERNET("Phí Internet"), OTHER("Khoản phí khác");

    public final String label;
    FeeGroup(String label) { this.label = label; }

    public static FeeGroup classify(String code, String category, String name) {
        if (code != null) {
            String normalized = code.trim().toUpperCase(Locale.ROOT);
            if ("DONATION".equals(normalized)) return CONTRIBUTION;
            try { return valueOf(normalized); } catch (IllegalArgumentException ignored) { }
        }
        return classify(category, name);
    }

    public static FeeGroup classify(String category, String name) {
        if (category != null) {
            try { return valueOf(category.toUpperCase(Locale.ROOT)); } catch (IllegalArgumentException ignored) { }
        }
        String text = Normalizer.normalize(name == null ? "" : name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D').toLowerCase(Locale.ROOT);
        if (text.contains("phi quan ly")) return MANAGEMENT;
        if (text.contains("phi dich vu")) return SERVICE;
        if ("VOLUNTARY".equalsIgnoreCase(category) || text.contains("dong gop") || text.contains("quy ") || text.equals("quy") || text.contains("tu thien")) return CONTRIBUTION;
        if (text.contains("internet")) return INTERNET;
        if (text.contains("gui xe") || text.contains("do xe") || text.contains("xe may") || text.contains("o to")) return PARKING;
        if (text.contains("quan ly")) return MANAGEMENT;
        if (text.contains("dich vu")) return SERVICE;
        if (text.matches(".*\\bdien\\b.*")) return ELECTRICITY;
        if (text.matches(".*\\bnuoc\\b.*")) return WATER;
        return OTHER;
    }
}
