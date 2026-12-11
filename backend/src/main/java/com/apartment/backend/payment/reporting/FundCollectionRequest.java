package com.apartment.backend.payment.reporting;

import com.apartment.backend.payment.entity.Payment.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record FundCollectionRequest(
        @NotNull @Positive Long feeId,
        @NotNull PaymentMethod paymentMethod,
        @NotEmpty @Size(max = 100) List<@NotNull @Valid Item> items) {
    public record Item(@NotNull @Positive Long apartmentId,
            @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotNull @PositiveOrZero BigDecimal expectedCollected,
            @Positive Long expectedLastPaymentId) {}
}
