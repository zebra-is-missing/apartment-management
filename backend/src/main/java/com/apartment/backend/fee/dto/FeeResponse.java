package com.apartment.backend.fee.dto;
import com.apartment.backend.payment.reporting.FeeGroup;
import java.math.BigDecimal;
import java.time.LocalDate;
public record FeeResponse(Long feeId, String feeName, String feeCategory,
                          String calculationType, BigDecimal unitPrice, Boolean isActive,
                          String description, String feeCode, String feePeriod,
                          LocalDate openFrom, LocalDate openUntil, String status) {
    public boolean isFund() {
        return FeeGroup.classify(feeCode, feeCategory, feeName) == FeeGroup.CONTRIBUTION;
    }
}
