package com.apartment.backend.resident.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ResidentDtos {

    private ResidentDtos() {
    }

    public record ResidentRequest(
            String fullName,
            LocalDate dateOfBirth,
            String gender,
            String phoneNumber,
            String idCardNumber,
            Long apartmentId,
            Boolean isHeadOfHousehold,
            String relationshipToHead,
            LocalDate moveInDate,
            LocalDate moveOutDate
    ) {
    }

    public record ApartmentLinkSummary(
            Long linkId,
            Long apartmentId,
            String apartmentNumber,
            Integer floor,
            Boolean isHeadOfHousehold,
            String relationshipToHead,
            LocalDate moveInDate,
            LocalDate moveOutDate
    ) {
    }

    public enum ResidenceEventType {
        BIRTH, DEATH, MOVE_IN, MOVE_OUT, HOUSEHOLD_SPLIT
    }

    public record ResidenceEventRequest(
            ResidenceEventType type,
            LocalDate date,
            Long apartmentId,
            Boolean isHeadOfHousehold,
            String relationshipToHead
    ) {
    }

    public record ResidenceEvent(
            ResidenceEventType type,
            LocalDate date,
            Long linkId,
            Long apartmentId,
            String apartmentNumber
    ) {
    }

    public record ResidentResponse(
            Long id,
            String fullName,
            LocalDate dateOfBirth,
            String gender,
            String phoneNumber,
            String idCardNumber,
            LocalDateTime createdAt,
            List<ApartmentLinkSummary> apartments,
            Long apartmentId,
            String apartmentNumber,
            Boolean isHeadOfHousehold,
            String relationshipToHead,
            LocalDate moveInDate,
            LocalDate moveOutDate,
            String residencyStatus
    ) {
    }

    public record ApiError(String error) {
    }

    public record ApiMessage(String message) {
    }
}
