package com.apartment.backend.payment.dto;

import java.math.BigDecimal;

public class PaymentStatisticsResponse {

    private BigDecimal totalAmountDue;
    private BigDecimal totalCollected;
    private BigDecimal totalOutstanding;

    public PaymentStatisticsResponse() {
    }

    public PaymentStatisticsResponse(BigDecimal totalAmountDue,
                                    BigDecimal totalCollected,
                                    BigDecimal totalOutstanding) {
        this.totalAmountDue = totalAmountDue;
        this.totalCollected = totalCollected;
        this.totalOutstanding = totalOutstanding;
    }

    public BigDecimal getTotalAmountDue() {
        return totalAmountDue;
    }

    public void setTotalAmountDue(BigDecimal totalAmountDue) {
        this.totalAmountDue = totalAmountDue;
    }

    public BigDecimal getTotalCollected() {
        return totalCollected;
    }

    public void setTotalCollected(BigDecimal totalCollected) {
        this.totalCollected = totalCollected;
    }

    public BigDecimal getTotalOutstanding() {
        return totalOutstanding;
    }

    public void setTotalOutstanding(BigDecimal totalOutstanding) {
        this.totalOutstanding = totalOutstanding;
    }
}
