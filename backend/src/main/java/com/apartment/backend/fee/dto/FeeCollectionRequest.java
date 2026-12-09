package com.apartment.backend.fee.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record FeeCollectionRequest(
    @NotNull @Positive Long apartmentId,
    @NotBlank @Pattern(regexp = "MANDATORY|VOLUNTARY") String category,
    @Pattern(regexp = "SERVICE|MANAGEMENT") String feeType,
    @Positive @Digits(integer = 10, fraction = 0) BigDecimal unitPrice,
    @Positive @Digits(integer = 10, fraction = 0) BigDecimal amount,
    @Size(max = 2000) String description
) {}
