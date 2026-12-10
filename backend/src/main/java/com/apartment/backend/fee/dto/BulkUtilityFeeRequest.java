package com.apartment.backend.fee.dto;

import java.math.BigDecimal;
import java.util.List;

public record BulkUtilityFeeRequest(
        Long feeId,
        List<Item> items
) {
    public record Item(
            Long apartmentFeeId,
            BigDecimal amountDue,
            BigDecimal expectedAmount
    ) {}
}