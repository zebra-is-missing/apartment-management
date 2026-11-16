
package com.apartment.backend.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ApartmentFeeResponse {

    private Long apartmentFeeId;
    private Long apartmentId;
    private Long feeId;
    private String feePeriod;
    private BigDecimal amountDue;
    private LocalDate dueDate;
    private String paymentStatus;

    public ApartmentFeeResponse() {
    }

    public ApartmentFeeResponse(
            Long apartmentFeeId,
            Long apartmentId,
            Long feeId,
            String feePeriod,
            BigDecimal amountDue,
            LocalDate dueDate,
            String paymentStatus
    ) {
        this.apartmentFeeId = apartmentFeeId;
        this.apartmentId = apartmentId;
        this.feeId = feeId;
        this.feePeriod = feePeriod;
        this.amountDue = amountDue;
        this.dueDate = dueDate;
        this.paymentStatus = paymentStatus;
    }

    public Long getApartmentFeeId() {
        return apartmentFeeId;
    }

    public void setApartmentFeeId(Long apartmentFeeId) {
        this.apartmentFeeId = apartmentFeeId;
    }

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
