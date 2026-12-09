package com.apartment.backend.fee.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "fees")
public class Fee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "fee_id")
    private Long feeId;

    @Column(name = "fee_name", nullable = false, length = 100)
    private String feeName;

    @Column(name = "fee_category", length = 50)
    private String feeCategory;

    @Column(name = "calculation_type", length = 50)
    private String calculationType;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Getters and Setters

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

    public void setIsActive(Boolean active) {
        isActive = active;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    @Column(name = "fee_code", length = 30)
    private String feeCode;

    @Column(name = "fee_period", length = 20)
    private String feePeriod;

    @Column(name = "open_from")
    private java.time.LocalDate openFrom;

    @Column(name = "open_until")
    private java.time.LocalDate openUntil;

    public String getFeeCode() { return feeCode; }
    public void setFeeCode(String value) { this.feeCode = value; }
    public String getFeePeriod() { return feePeriod; }
    public void setFeePeriod(String value) { this.feePeriod = value; }
    public java.time.LocalDate getOpenFrom() { return openFrom; }
    public void setOpenFrom(java.time.LocalDate value) { this.openFrom = value; }
    public java.time.LocalDate getOpenUntil() { return openUntil; }
    public void setOpenUntil(java.time.LocalDate value) { this.openUntil = value; }
}
