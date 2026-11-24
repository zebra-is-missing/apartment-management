
package com.apartment.backend.fee.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class FeeRequest {

    @NotBlank(message = "Fee name is required")
    @Size(max = 100, message = "Fee name must not exceed 100 characters")
    private String feeName;

    @Size(max = 50, message = "Fee category must not exceed 50 characters")
    private String feeCategory;

    @Size(max = 50, message = "Calculation type must not exceed 50 characters")
    private String calculationType;

    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", inclusive = true,
            message = "Unit price must be non-negative")
    private BigDecimal unitPrice;

    private Boolean isActive = true;

    private String description;

    public String getFeeName() {
        return feeName;
    }

    public void setFeeName(String feeName) {
        this.feeName = feeName;
    }

    public String getFeeCategory() {
        return feeCategory;
    }

    public void setFeeCategory(String feeCategory) {
        this.feeCategory = feeCategory;
    }

    public String getCalculationType() {
        return calculationType;
    }

    public void setCalculationType(String calculationType) {
        this.calculationType = calculationType;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
