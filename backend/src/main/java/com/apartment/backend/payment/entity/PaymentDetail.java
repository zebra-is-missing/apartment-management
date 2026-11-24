package com.apartment.backend.payment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(
    name = "payment_details",
    uniqueConstraints = {
        @jakarta.persistence.UniqueConstraint(
            name = "uq_payment_details_apartment_fee",
            columnNames = "apartment_fee_id"
        )
    }
)
public class PaymentDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payment_detail_id")
    private Long paymentDetailId;

    @Column(name = "payment_id", nullable = false)
    private Long paymentId;

    @Column(name = "apartment_fee_id", nullable = false)
    private Long apartmentFeeId;

    @Column(name = "amount_paid", nullable = false, precision = 12, scale = 2)
    private BigDecimal amountPaid;

    public PaymentDetail() {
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
