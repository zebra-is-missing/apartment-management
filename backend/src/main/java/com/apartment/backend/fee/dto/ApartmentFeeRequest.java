package com.apartment.backend.fee.dto;
import java.math.BigDecimal;
public record ApartmentFeeRequest(Long apartmentId, Long feeId, String category,
                                  BigDecimal amountDue, String description, String feeName, String feePeriod) {
    public ApartmentFeeRequest(Long apartmentId, Long feeId, String category, BigDecimal amountDue, String description, String feeName) {
        this(apartmentId, feeId, category, amountDue, description, feeName, null);
    }
    public ApartmentFeeRequest(Long apartmentId, Long feeId, String category,
                               BigDecimal amountDue, String description) {
        this(apartmentId, feeId, category, amountDue, description, null);
    }
}
