package com.apartment.backend.payment.reporting;

public enum FeePolicy {
    MANDATORY, VOLUNTARY, UNCLASSIFIED;

    public static FeePolicy resolve(FeeGroup group, String category) {
        if (group == FeeGroup.CONTRIBUTION) return VOLUNTARY;
        // Usage fees are owed only after the Fee module has created an obligation.
        if (group != FeeGroup.OTHER) return MANDATORY;
        if ("VOLUNTARY".equalsIgnoreCase(category)) return VOLUNTARY;
        // The Fee module creates OTHER charges with a fixed amount due and a due date.
        if ("MANDATORY".equalsIgnoreCase(category) || "OTHER".equalsIgnoreCase(category)) return MANDATORY;
        return UNCLASSIFIED;
    }

    public static void requireFixedPayment(String category, String name) {
        if ("VOLUNTARY".equalsIgnoreCase(category)
                || resolve(FeeGroup.classify(category, name), category) == VOLUNTARY) {
            throw new IllegalArgumentException("Khoản tự nguyện phải được ghi nhận qua chức năng đóng góp.");
        }
    }
}
