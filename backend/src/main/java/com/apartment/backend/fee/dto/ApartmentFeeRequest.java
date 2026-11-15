
package com.apartment.backend.fee.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ApartmentFeeRequest {

    @NotNull(message = "Apartment ID is required")
    @Positive(message = "Apartment ID must be positive")
    private Long apartmentId;

    @NotNull(message = "Fee ID is required")
    @Positive(message = "Fee ID must be positive")
    private Long feeId;

    @NotBlank(message = "Fee period is required")
    @Size(max = 20, message = "Fee period must not exceed 20 characters")
    private String feePeriod;

    @NotNull(message = "Amount due is required")
    @DecimalMin(value = "0.0", inclusive = true,
            message = "Amount due must be non-negative")
    private BigDecimal amountDue;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    @Size(max = 20, message = "Payment status must not exceed 20 characters")
    private String paymentStatus = "UNPAID";

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public Long getFeeId() {
        return feeId;
    }

    public void setFeeId(Long feeId) {
        this.feeId = feeId;
    }

    public String getFeePeriod() {
        return feePeriod;
    }

    public void setFeePeriod(String feePeriod) {
        this.feePeriod = feePeriod;
    }

    public BigDecimal getAmountDue() {
        return amountDue;
    }

    public void setAmountDue(BigDecimal amountDue) {
        this.amountDue = amountDue;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }
}
