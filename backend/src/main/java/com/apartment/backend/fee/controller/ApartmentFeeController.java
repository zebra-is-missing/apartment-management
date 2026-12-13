package com.apartment.backend.fee.controller;

import com.apartment.backend.fee.dto.BulkUtilityFeeRequest;
import java.util.Map;
import com.apartment.backend.fee.dto.ApartmentFeeRequest;
import com.apartment.backend.fee.dto.ApartmentFeeResponse;
import com.apartment.backend.fee.service.ApartmentFeeService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/apartment-fees")
public class ApartmentFeeController {

        private final ApartmentFeeService apartmentFeeService;

        public ApartmentFeeController(
                        ApartmentFeeService apartmentFeeService) {
                this.apartmentFeeService = apartmentFeeService;
        }

        // GET /api/apartment-fees
        @GetMapping
        public ResponseEntity<List<ApartmentFeeResponse>> getAllApartmentFees() {
                return ResponseEntity.ok(
                                apartmentFeeService.getAllApartmentFees());
        }

        // GET /api/apartment-fees/{id}
        @GetMapping("/{id}")
        public ResponseEntity<ApartmentFeeResponse> getApartmentFeeById(
                        @PathVariable Long id) {
                return ResponseEntity.ok(
                                apartmentFeeService.getApartmentFeeById(id));
        }

        // GET /api/apartment-fees/apartment/{apartmentId}
        @GetMapping("/apartment/{apartmentId}")
        public ResponseEntity<List<ApartmentFeeResponse>> getFeesByApartmentId(
                        @PathVariable Long apartmentId) {
                return ResponseEntity.ok(
                                apartmentFeeService.getFeesByApartmentId(apartmentId));
        }

        // GET /api/apartment-fees/status/{status}
        @GetMapping("/status/{status}")
        public ResponseEntity<List<ApartmentFeeResponse>> getFeesByPaymentStatus(
                        @PathVariable String status) {
                return ResponseEntity.ok(
                                apartmentFeeService.getFeesByPaymentStatus(status));
        }

        // POST /api/apartment-fees
        @PostMapping
        public ResponseEntity<ApartmentFeeResponse> createApartmentFee(
                        @Valid @RequestBody ApartmentFeeRequest request) {
                ApartmentFeeResponse response = apartmentFeeService.createApartmentFee(request);

                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(response);
        }

        // PUT /api/apartment-fees/{id}
        @PutMapping("/{id}")
        public ResponseEntity<ApartmentFeeResponse> updateApartmentFee(
                        @PathVariable Long id,
                        @Valid @RequestBody ApartmentFeeRequest request) {
                return ResponseEntity.ok(
                                apartmentFeeService.updateApartmentFee(id, request));
        }

        // DELETE /api/apartment-fees/{id}
        @DeleteMapping("/{id}")
        public ResponseEntity<Void> deleteApartmentFee(
                        @PathVariable Long id) {
                apartmentFeeService.deleteApartmentFee(id);

                return ResponseEntity.noContent().build();
        }

        @GetMapping("/apartments")
        public java.util.List<com.apartment.backend.fee.dto.FeeApartment> getApartments(
                        @RequestParam(required = false) String feePeriod) {
                return apartmentFeeService.getApartments(feePeriod);
        }

        @GetMapping("/fee/{feeId}")
        public ResponseEntity<List<ApartmentFeeResponse>> getFeesByFeeId(
                        @PathVariable Long feeId) {
                return ResponseEntity.ok(
                                apartmentFeeService.getFeesByFeeId(feeId));
        }
        @PutMapping("/bulk")
public ResponseEntity<Map<String, Object>> bulkUpdateUtilityFees(
        @RequestBody BulkUtilityFeeRequest request
) {
    int updatedCount =
            apartmentFeeService.bulkUpdateUtilityFees(request);

    return ResponseEntity.ok(
            Map.of(
                    "message", "Cập nhật hóa đơn thành công",
                    "updatedCount", updatedCount
            )
    );
}
}
