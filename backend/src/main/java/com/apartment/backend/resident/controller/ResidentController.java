package com.apartment.backend.resident.controller;

import com.apartment.backend.resident.dto.ResidentDtos.ApiError;
import com.apartment.backend.resident.dto.ResidentDtos.ApiMessage;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEvent;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEventRequest;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentRequest;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentResponse;
import com.apartment.backend.resident.service.ResidentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/residents")
@CrossOrigin(origins = "*")
public class ResidentController {

    private final ResidentService residentService;

    public ResidentController(ResidentService residentService) {
        this.residentService = residentService;
    }

    @GetMapping
    public List<ResidentResponse> getAllResidents(
            @RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) String status
    ) {
        return residentService.getAllResidents(apartmentId, status);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ResidentResponse> getResidentById(@PathVariable Long id) {
        return residentService.getResidentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/residence-events")
    public List<ResidenceEvent> getResidenceEvents(@PathVariable Long id) {
        return residentService.getResidenceEvents(id);
    }

    @PostMapping("/{id}/residence-events")
    public List<ResidenceEvent> recordResidenceEvent(@PathVariable Long id, @RequestBody ResidenceEventRequest request) {
        return residentService.recordResidenceEvent(id, request);
    }

    @PostMapping
    public ResponseEntity<?> createResident(@RequestBody ResidentRequest request) {
        try {
            return ResponseEntity.ok(residentService.createResident(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new ApiError(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateResident(@PathVariable Long id, @RequestBody ResidentRequest request) {
        try {
            return ResponseEntity.ok(residentService.updateResident(id, request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new ApiError(e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteResident(@PathVariable Long id) {
        try {
            residentService.deleteResident(id);
            return ResponseEntity.ok(new ApiMessage("Xóa cư dân thành công!"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new ApiError(e.getMessage()));
        }
    }
}
