package com.apartment.backend.payment.controller;

import com.apartment.backend.payment.dto.ApartmentFeeResponse;
import com.apartment.backend.payment.service.PaymentService;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/apartment-fees")
@Validated
public class ApartmentFeeController {

    private final PaymentService paymentService;

    public ApartmentFeeController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/apartment/{apartmentId}")
    public ResponseEntity<List<ApartmentFeeResponse>> getApartmentFeesByApartmentId(@PathVariable Long apartmentId) {
        List<ApartmentFeeResponse> apartmentFees = paymentService.getApartmentFeesByApartmentId(apartmentId);
        return ResponseEntity.ok(apartmentFees);
    }
}
