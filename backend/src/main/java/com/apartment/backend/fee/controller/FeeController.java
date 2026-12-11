package com.apartment.backend.fee.controller;

import com.apartment.backend.fee.dto.FeeRequest;
import com.apartment.backend.fee.dto.FeeResponse;
import com.apartment.backend.fee.service.FeeService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fees")
public class FeeController {

    private final FeeService feeService;

    public FeeController(FeeService feeService) {
        this.feeService = feeService;
    }

    // GET /api/fees
    @GetMapping
    public ResponseEntity<List<FeeResponse>> getAllFees() {
        return ResponseEntity.ok(feeService.getAllFees());
    }

    // GET /api/fees/{id}
    @GetMapping("/{id}")
    public ResponseEntity<FeeResponse> getFeeById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(feeService.getFeeById(id));
    }

    // POST /api/fees
    @PostMapping
    public ResponseEntity<FeeResponse> createFee(
            @Valid @RequestBody FeeRequest request
    ) {
        FeeResponse response = feeService.createFee(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // PUT /api/fees/{id}
    @PutMapping("/{id}")
    public ResponseEntity<FeeResponse> updateFee(
            @PathVariable Long id,
            @Valid @RequestBody FeeRequest request
    ) {
        return ResponseEntity.ok(
                feeService.updateFee(id, request)
        );
    }

    // DELETE /api/fees/{id}
    // Soft delete: deactivate instead of removing the record
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateFee(
            @PathVariable Long id
    ) {
        feeService.deactivateFee(id);

        return ResponseEntity.noContent().build();
    }
    public record ExtendFundRequest(java.time.LocalDate openUntil) {}

    @PatchMapping("/{id}/extend")
    public FeeResponse extendFund(@PathVariable Long id, @RequestBody ExtendFundRequest request) {
        return feeService.extendFund(id, request.openUntil());
    }

    @PatchMapping("/{id}/close")
    public ResponseEntity<Void> closeFee(@PathVariable Long id) {
        feeService.deactivateFee(id);
        return ResponseEntity.noContent().build();
    }
}
