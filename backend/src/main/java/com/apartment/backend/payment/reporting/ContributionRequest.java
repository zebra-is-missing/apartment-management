package com.apartment.backend.payment.reporting;

import com.apartment.backend.payment.entity.Payment.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record ContributionRequest(
        @NotNull @Positive Long apartmentId,
        Long receivedBy, // Legacy payload field; ignored by the controller.
        @NotNull PaymentMethod paymentMethod,
        @NotEmpty @Size(max = 100) List<@NotNull @Valid Item> items) {
    public record Item(@NotNull @Positive Long apartmentFeeId,
            @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal amount) {}
}
