package com.apartment.backend.fee.service;

import com.apartment.backend.fee.entity.Fee;
import com.apartment.backend.fee.repository.FeeRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class FeeServiceTest {

    private FeeRepository feeRepository;
    private FeeService feeService;

    @BeforeEach
    void setUp() {
        feeRepository = mock(FeeRepository.class);
        feeService = new FeeService(feeRepository, mock(com.apartment.backend.fee.repository.ApartmentFeeRepository.class), mock(com.apartment.backend.fee.repository.FeeApartmentRepository.class));
    }

    @Test
    void getFeeById_whenNotFound_shouldReturn404() {
        when(feeRepository.findById(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> feeService.getFeeById(999L)
                );

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode()
        );
    }

    @Test
    void deactivateFee_shouldSetIsActiveFalse() {
        Fee fee = new Fee();
        fee.setIsActive(true);

        when(feeRepository.findForUpdate(1L))
                .thenReturn(Optional.of(fee));

        feeService.deactivateFee(1L);

        assertFalse(fee.getIsActive());
        verify(feeRepository).save(fee);
    }

    @Test
    void deactivateFee_whenNotFound_shouldReturn404() {
        when(feeRepository.findForUpdate(999L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception =
                assertThrows(
                        ResponseStatusException.class,
                        () -> feeService.deactivateFee(999L)
                );

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode()
        );

        verify(feeRepository, never()).save(any(Fee.class));
    }
}
