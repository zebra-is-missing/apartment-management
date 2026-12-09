package com.apartment.backend.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record FeeCollectionResponse(
    Long apartmentFeeId, Long apartmentId, String apartmentNumber,
    String feeName, String category, String calculationMethod,
    BigDecimal amountDue, String paymentStatus, LocalDateTime createdAt,
    String description
) {}
