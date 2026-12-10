package com.apartment.backend.resident.service;

import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEvent;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEventRequest;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEventType;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentRequest;
import com.apartment.backend.resident.entity.ApartmentResident;
import com.apartment.backend.resident.entity.Resident;
import com.apartment.backend.resident.repository.ApartmentResidentRepository;
import com.apartment.backend.resident.repository.ResidenceDeclarationRepository;
import com.apartment.backend.resident.repository.ResidentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.apartment.backend.resident.dto.ResidentDtos.ResidenceEventType.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ResidentServiceTest {
    private final ResidentRepository residents = mock(ResidentRepository.class);
    private final ApartmentResidentRepository stays = mock(ApartmentResidentRepository.class);
    private final ApartmentRepository apartments = mock(ApartmentRepository.class);
    private final ResidentService service = new ResidentService(residents, stays, apartments,
            mock(ResidenceDeclarationRepository.class));
    private final List<ApartmentResident> storedStays = new ArrayList<>();

    @BeforeEach
    void setUp() {
        var resident = new Resident();
        ReflectionTestUtils.setField(resident, "id", 1L);
        when(residents.findForUpdate(1L)).thenReturn(Optional.of(resident));
        when(residents.findById(1L)).thenReturn(Optional.of(resident));
        when(residents.save(resident)).thenReturn(resident);
        when(stays.findByResident_Id(1L)).thenAnswer(invocation -> List.copyOf(storedStays));
        when(stays.save(any(ApartmentResident.class))).thenAnswer(invocation -> {
            ApartmentResident stay = invocation.getArgument(0);
            ReflectionTestUtils.setField(stay, "id", storedStays.size() + 1L);
            storedStays.add(stay);
            return stay;
        });
        when(apartments.findById(10L)).thenReturn(Optional.of(apartment(10L, "A101")));
        when(apartments.findById(20L)).thenReturn(Optional.of(apartment(20L, "B201")));
    }

    @Test
    void editingApartmentAndReturningPreservesBothEarlierStays() {
        service.updateResident(1L, profile(10L, "2020-01-01"));
        service.updateResident(1L, profile(20L, "2021-01-01"));
        var result = service.updateResident(1L, profile(10L, "2022-01-01"));

        assertThat(result.apartmentId()).isEqualTo(10L);
        assertThat(result.residencyStatus()).isEqualTo("RESIDING");
        assertThat(storedStays).hasSize(3);
        assertThat(storedStays.get(0).getApartment().getApartmentNumber()).isEqualTo("A101");
        assertThat(storedStays.get(0).getMoveInDate()).isEqualTo("2020-01-01");
        assertThat(storedStays.get(0).getMoveOutDate()).isEqualTo("2021-01-01");
        assertThat(storedStays.get(1).getMoveOutDate()).isEqualTo("2022-01-01");
        assertThat(storedStays.get(2).getMoveOutDate()).isNull();
    }

    @Test
    void recordsFiveEventTypesAndEndsOccupancyOnDeath() {
        record(BIRTH, "2000-01-01", null);
        record(MOVE_IN, "2020-01-01", 10L);
        record(HOUSEHOLD_SPLIT, "2021-01-01", 20L);
        record(HOUSEHOLD_SPLIT, "2021-01-01", 20L);
        record(MOVE_OUT, "2022-01-01", null);
        record(MOVE_IN, "2023-01-01", 20L);
        var history = record(DEATH, "2024-01-01", null);

        assertThat(history).extracting(ResidenceEvent::type)
                .containsExactly(DEATH, MOVE_IN, MOVE_OUT, HOUSEHOLD_SPLIT, MOVE_OUT, MOVE_IN, BIRTH);
        assertThat(storedStays).hasSize(3);
        assertThat(storedStays.get(1).getIsHeadOfHousehold()).isTrue();
        assertThat(storedStays.get(2).getMoveOutDate()).isEqualTo("2024-01-01");
        assertThat(service.getResidentById(1L).orElseThrow().residencyStatus()).isEqualTo("DECEASED");
        assertThatThrownBy(() -> record(MOVE_IN, "2025-01-01", 10L))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void futureTransferKeepsCurrentApartmentUntilEffectiveDate() {
        service.updateResident(1L, profile(10L, "2020-01-01"));
        var result = service.updateResident(1L, profile(20L, "2099-01-01"));

        assertThat(result.apartmentId()).isEqualTo(10L);
        assertThat(result.residencyStatus()).isEqualTo("RESIDING");
        assertThat(result.moveOutDate()).isEqualTo("2099-01-01");
        assertThat(result.apartments()).hasSize(2);
    }

    private List<ResidenceEvent> record(ResidenceEventType type, String date, Long apartmentId) {
        return service.recordResidenceEvent(1L,
                new ResidenceEventRequest(type, LocalDate.parse(date), apartmentId, null, null));
    }

    private ResidentRequest profile(Long apartmentId, String date) {
        return new ResidentRequest("Cư dân", null, null, null, null, apartmentId, false, null,
                LocalDate.parse(date), null);
    }

    private Apartment apartment(long id, String number) {
        var apartment = new Apartment();
        ReflectionTestUtils.setField(apartment, "id", id);
        apartment.setApartmentNumber(number);
        return apartment;
    }
}
