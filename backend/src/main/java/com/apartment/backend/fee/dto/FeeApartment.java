package com.apartment.backend.fee.dto;
import java.math.BigDecimal;
public record FeeApartment(Long apartmentId, String apartmentNumber, BigDecimal area,
                           int motorbikeCount, int carCount) {}
