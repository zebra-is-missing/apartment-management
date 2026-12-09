package com.apartment.backend.fee.dto;

import java.math.BigDecimal;

public class FeeResponse {

    private Long feeId;
    private String feeName;
    private String feeCategory;
    private String calculationType;
    private BigDecimal unitPrice;
    private Boolean isActive;
    private String description;
    private String collectionCode;

    public FeeResponse() {
    }

    public FeeResponse(
            Long feeId,
            String feeName,
            String feeCategory,
            String calculationType,
            BigDecimal unitPrice,
            Boolean isActive,
            String description
    ) {
        this.feeId = feeId;
        this.feeName = feeName;
        this.feeCategory = feeCategory;
        this.calculationType = calculationType;
        this.unitPrice = unitPrice;
        this.isActive = isActive;
        this.description = description;
    }

    public Long getFeeId() {
        return feeId;
    }

    public void setFeeId(Long feeId) {
        this.feeId = feeId;
    }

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

    public String getCollectionCode() {
        return collectionCode;
    }

    public void setCollectionCode(String collectionCode) {
        this.collectionCode = collectionCode;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
