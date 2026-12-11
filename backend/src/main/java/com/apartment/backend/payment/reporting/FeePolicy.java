package com.apartment.backend.payment.reporting;

public enum FeePolicy {
    MANDATORY, VOLUNTARY, UNCLASSIFIED;

    public static FeePolicy resolve(FeeGroup group, String category) {
        if (group == FeeGroup.CONTRIBUTION) return VOLUNTARY;
        // Usage fees are owed only after the Fee module has created an obligation.
        if (group != FeeGroup.OTHER) return MANDATORY;
        if ("VOLUNTARY".equalsIgnoreCase(category)) return VOLUNTARY;
        if ("MANDATORY".equalsIgnoreCase(category) || "OTHER".equalsIgnoreCase(category)) return MANDATORY;
        return UNCLASSIFIED;
    }
}
