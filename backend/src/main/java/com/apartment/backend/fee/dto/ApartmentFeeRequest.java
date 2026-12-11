package com.apartment.backend.fee.dto;
import java.math.BigDecimal;
public record ApartmentFeeRequest(Long apartmentId, Long feeId, String category,
                                  BigDecimal amountDue, String description, String feeName) {
    public ApartmentFeeRequest(Long apartmentId, Long feeId, String category,
                               BigDecimal amountDue, String description) {
        this(apartmentId, feeId, category, amountDue, description, null);
    }
}
