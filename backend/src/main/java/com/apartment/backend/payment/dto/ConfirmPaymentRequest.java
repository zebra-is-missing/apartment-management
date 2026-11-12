package com.apartment.backend.payment.dto;

import com.apartment.backend.payment.entity.Payment;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public class ConfirmPaymentRequest {

    @NotNull(message = "apartmentId must not be null.")
    @Positive(message = "apartmentId must be greater than 0.")
    private Long apartmentId;

    @NotEmpty(message = "apartmentFeeIds must not be empty.")
    @Valid
    private List<@NotNull(message = "apartmentFeeIds entries must not be null.") @Positive(message = "apartmentFeeIds entries must be greater than 0.") Long> apartmentFeeIds;

    @NotNull(message = "paymentMethod must not be null.")
    private Payment.PaymentMethod paymentMethod;

    @NotNull(message = "receivedBy must not be null.")
    @Positive(message = "receivedBy must be greater than 0.")
    private Long receivedBy;

    public ConfirmPaymentRequest() {
    }

    public ConfirmPaymentRequest(Long apartmentId, List<Long> apartmentFeeIds,
                                Payment.PaymentMethod paymentMethod, Long receivedBy) {
        this.apartmentId = apartmentId;
        this.apartmentFeeIds = apartmentFeeIds;
        this.paymentMethod = paymentMethod;
        this.receivedBy = receivedBy;
    }

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public List<Long> getApartmentFeeIds() {
        return apartmentFeeIds;
    }

    public void setApartmentFeeIds(List<Long> apartmentFeeIds) {
        this.apartmentFeeIds = apartmentFeeIds;
    }

    public Payment.PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(Payment.PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public Long getReceivedBy() {
        return receivedBy;
    }

    public void setReceivedBy(Long receivedBy) {
        this.receivedBy = receivedBy;
    }
}
