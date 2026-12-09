package com.apartment.backend.fee.dto;
import java.math.BigDecimal;
public record CollectionApartmentResponse(Long id, String apartmentNumber, BigDecimal area) {}
