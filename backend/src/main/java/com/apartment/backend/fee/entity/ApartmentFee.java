package com.apartment.backend.fee.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "apartment_fees")
public class ApartmentFee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "apartment_fee_id")
    private Long apartmentFeeId;

    @Column(name = "apartment_id", nullable = false)
    private Long apartmentId;

    @Column(name = "fee_id", nullable = false)
    private Long feeId;

    @Column(name = "fee_period", nullable = false, length = 20)
    private String feePeriod;

    @Column(name = "contribution_no", nullable = false)
    private int contributionNo;

    public int getContributionNo() { return contributionNo; }
    public void setContributionNo(int value) { contributionNo = value; }

    @Column(name = "amount_due", precision = 12, scale = 2)
    private BigDecimal amountDue;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(name = "payment_status", nullable = false, length = 20)
    private String paymentStatus = "UNPAID";

    // Getters and Setters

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

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "created_at")
    private java.time.LocalDateTime createdAt;

    @Column(name = "area_snapshot", precision = 8, scale = 2)
    private BigDecimal areaSnapshot;

    @Column(name = "motorbike_snapshot")
    private Integer motorbikeSnapshot;

    @Column(name = "car_snapshot")
    private Integer carSnapshot;

    public String getDescription() { return description; }
    public void setDescription(String value) { this.description = value; }
    public java.time.LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(java.time.LocalDateTime value) { this.createdAt = value; }
    public BigDecimal getAreaSnapshot() { return areaSnapshot; }
    public void setAreaSnapshot(BigDecimal value) { this.areaSnapshot = value; }
    public Integer getMotorbikeSnapshot() { return motorbikeSnapshot; }
    public void setMotorbikeSnapshot(Integer value) { this.motorbikeSnapshot = value; }
    public Integer getCarSnapshot() { return carSnapshot; }
    public void setCarSnapshot(Integer value) { this.carSnapshot = value; }
}
