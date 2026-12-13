package com.apartment.backend.apartment.service;

import com.apartment.backend.account.security.AuthPrincipal;
import com.apartment.backend.apartment.controller.ApartmentVehicleController;
import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.entity.ApartmentVehicle;
import com.apartment.backend.apartment.entity.ApartmentVehicle.Type;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.apartment.repository.ApartmentVehicleRepository;
import com.apartment.backend.fee.service.ParkingChargeService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ApartmentVehicleServiceTest {
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 11);
    private final ApartmentRepository apartments = mock(ApartmentRepository.class);
    private final ApartmentVehicleRepository vehicles = mock(ApartmentVehicleRepository.class);
    private final ParkingChargeService parking = mock(ParkingChargeService.class);
    private final ApartmentVehicleService service = new ApartmentVehicleService(apartments, vehicles,
            Clock.fixed(Instant.parse("2026-12-11T00:00:00Z"), ZoneOffset.UTC), parking);

    @Test
    void supplementsAnExistingCountAndCancelsOnlyOnce() {
        Apartment apartment = new Apartment();
        apartment.setMotorbikeCount(2);
        when(apartments.findForUpdate(1L)).thenReturn(Optional.of(apartment));
        when(apartments.countRegisteredVehicles(1L, "MOTORBIKE")).thenReturn(1L);
        when(vehicles.saveAndFlush(any(ApartmentVehicle.class))).thenAnswer(call -> call.getArgument(0));

        ApartmentVehicle registration = service.register(1L, "29-A1 123.45", Type.MOTORBIKE, " Honda Vision ",
                TODAY, true, null, null, 9L).vehicle();
        assertEquals("29A112345", registration.getPlateNumber());
        assertEquals("Honda Vision", registration.getModel());
        assertEquals(2, apartment.getMotorbikeCount());
        when(vehicles.findByIdAndApartmentId(9L, 1L)).thenReturn(Optional.of(registration));

        service.cancel(1L, 9L);
        service.cancel(1L, 9L);
        assertEquals(TODAY, registration.getCancelledOn());
        assertEquals(1, apartment.getMotorbikeCount());
    }

    @Test
    void refusesToConsumeNonexistentOldCountAndCountsNewVehicle() {
        Apartment apartment = new Apartment();
        when(apartments.findForUpdate(1L)).thenReturn(Optional.of(apartment));
        assertThrows(ResponseStatusException.class,
                () -> service.register(1L, "30A12345", Type.CAR, null, TODAY, true, null, null, 9L));
        verify(vehicles, never()).saveAndFlush(any());

        when(vehicles.saveAndFlush(any(ApartmentVehicle.class))).thenAnswer(call -> call.getArgument(0));
        var preview = mock(ParkingChargeService.Preview.class);
        UUID requestId = UUID.randomUUID();
        service.register(1L, "30A12345", Type.CAR, null, TODAY, false, preview, requestId, 9L);
        assertEquals(1, apartment.getCarCount());
        verify(parking).apply(eq(apartment), any(ApartmentVehicle.class), eq(false), any(),
                eq(preview), eq(requestId), eq(9L));
    }

    @Test
    void plateDirectoryRequiresAnAdministrator() {
        var controller = new ApartmentVehicleController(service);
        var collector = new AuthPrincipal(9L, "collector", "COLLECTOR");
        assertEquals(HttpStatus.UNAUTHORIZED,
                assertThrows(ResponseStatusException.class, () -> controller.list(1L, null)).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN,
                assertThrows(ResponseStatusException.class, () -> controller.list(1L, collector)).getStatusCode());
        verifyNoInteractions(apartments, vehicles);
    }
}
