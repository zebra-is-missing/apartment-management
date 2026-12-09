package com.apartment.backend.fee.dto;
import java.math.BigDecimal;
import java.time.LocalDate;
public record FeeRequest(String feeCode, String feeName, BigDecimal unitPrice,
                         String feePeriod, LocalDate openFrom, LocalDate openUntil,
                         String description) {}
