package com.apartment.backend.payment.dto;

import com.apartment.backend.payment.entity.Payment;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public class ConfirmPaymentRequest {

    @NotNull(message = "Vui lòng chọn căn hộ.")
    @Positive(message = "Mã căn hộ phải lớn hơn 0.")
    private Long apartmentId;

    @NotEmpty(message = "Vui lòng chọn ít nhất một khoản thu.")
    @Valid
    private List<@NotNull(message = "Mã khoản thu không được để trống.") @Positive(message = "Mã khoản thu phải lớn hơn 0.") Long> apartmentFeeIds;

    @NotNull(message = "Vui lòng chọn phương thức thanh toán.")
    private Payment.PaymentMethod paymentMethod;

    // Legacy clients may send this field; controllers never use it as identity.
    private Long receivedBy;

    private BigDecimal expectedTotal;

    public BigDecimal getExpectedTotal() { return expectedTotal; }
    public void setExpectedTotal(BigDecimal expectedTotal) { this.expectedTotal = expectedTotal; }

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
