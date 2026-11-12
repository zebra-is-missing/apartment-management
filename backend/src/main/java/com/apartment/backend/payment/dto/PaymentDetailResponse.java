package com.apartment.backend.payment.dto;

import java.math.BigDecimal;

public class PaymentDetailResponse {

    private Long paymentDetailId;
    private Long paymentId;
    private Long apartmentFeeId;
    private BigDecimal amountPaid;

    public PaymentDetailResponse() {
    }

    public PaymentDetailResponse(Long paymentDetailId, Long paymentId, Long apartmentFeeId, BigDecimal amountPaid) {
        this.paymentDetailId = paymentDetailId;
        this.paymentId = paymentId;
        this.apartmentFeeId = apartmentFeeId;
        this.amountPaid = amountPaid;
    }

    public Long getPaymentDetailId() {
        return paymentDetailId;
    }

    public void setPaymentDetailId(Long paymentDetailId) {
        this.paymentDetailId = paymentDetailId;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public void setPaymentId(Long paymentId) {
        this.paymentId = paymentId;
    }

    public Long getApartmentFeeId() {
        return apartmentFeeId;
    }

    public void setApartmentFeeId(Long apartmentFeeId) {
        this.apartmentFeeId = apartmentFeeId;
    }

    public BigDecimal getAmountPaid() {
        return amountPaid;
    }

    public void setAmountPaid(BigDecimal amountPaid) {
        this.amountPaid = amountPaid;
    }
}
