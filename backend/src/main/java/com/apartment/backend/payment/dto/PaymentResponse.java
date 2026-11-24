package com.apartment.backend.payment.dto;

import com.apartment.backend.payment.entity.Payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PaymentResponse {

    private Long paymentId;
    private Long apartmentId;
    private BigDecimal totalAmount;
    private Payment.PaymentMethod paymentMethod;
    private LocalDateTime paidAt;
    private Long receivedBy;

    public PaymentResponse() {
    }

    public PaymentResponse(Long paymentId, Long apartmentId, BigDecimal totalAmount,
                          Payment.PaymentMethod paymentMethod, LocalDateTime paidAt, Long receivedBy) {
        this.paymentId = paymentId;
        this.apartmentId = apartmentId;
        this.totalAmount = totalAmount;
        this.paymentMethod = paymentMethod;
        this.paidAt = paidAt;
        this.receivedBy = receivedBy;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public void setPaymentId(Long paymentId) {
        this.paymentId = paymentId;
    }

    public Long getApartmentId() {
        return apartmentId;
    }

    public void setApartmentId(Long apartmentId) {
        this.apartmentId = apartmentId;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public Payment.PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(Payment.PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public LocalDateTime getPaidAt() {
        return paidAt;
    }

    public void setPaidAt(LocalDateTime paidAt) {
        this.paidAt = paidAt;
    }

    public Long getReceivedBy() {
        return receivedBy;
    }

    public void setReceivedBy(Long receivedBy) {
        this.receivedBy = receivedBy;
    }
}
