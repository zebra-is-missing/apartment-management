package com.apartment.backend.apartment.service;

import com.apartment.backend.apartment.dto.ApartmentRequest;
import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class ApartmentServiceTest {
    private final ApartmentRepository repository = mock(ApartmentRepository.class);
    private final ApartmentService service = new ApartmentService(repository);

    @Test
    void preventsDeletingAnApartmentWithOperationalHistory() {
        Apartment apartment = new Apartment();
        when(repository.findForUpdate(8L)).thenReturn(Optional.of(apartment));
        when(repository.hasReferences(8L)).thenReturn(1);

        var failure = assertThrows(ResponseStatusException.class, () -> service.delete(8L));

        assertEquals(HttpStatus.CONFLICT, failure.getStatusCode());
        verify(repository, never()).delete(apartment);
    }

    @Test
    void retainsTheNumberOfAnApartmentWithOperationalHistory() {
        Apartment apartment = new Apartment();
        apartment.setApartmentNumber("A403");
        ApartmentRequest request = new ApartmentRequest();
        request.setApartmentNumber("A404");
        when(repository.findForUpdate(8L)).thenReturn(Optional.of(apartment));
        when(repository.hasReferences(8L)).thenReturn(1);

        var failure = assertThrows(ResponseStatusException.class, () -> service.update(8L, request));

        assertEquals(HttpStatus.CONFLICT, failure.getStatusCode());
        assertEquals("A403", apartment.getApartmentNumber());
        verify(repository, never()).save(apartment);
    }
}
