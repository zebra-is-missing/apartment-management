package com.apartment.backend.fee.dto;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
public record ApartmentFeeResponse(Long apartmentFeeId, Long apartmentId, Long feeId,
 String feePeriod, BigDecimal amountDue, LocalDate dueDate, String paymentStatus,
 String apartmentNumber, String feeName, String feeCode, String feeCategory,
 String calculationType, String description, LocalDateTime createdAt,
 BigDecimal area, Integer motorbikeCount, Integer carCount, boolean editableAmount) {}
