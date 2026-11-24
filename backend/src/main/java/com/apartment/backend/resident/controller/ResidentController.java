package com.apartment.backend.resident.controller;

import com.apartment.backend.resident.entity.Resident;
import com.apartment.backend.resident.service.ResidentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/residents")
@CrossOrigin(origins = "*")
public class ResidentController {

    @Autowired
    private ResidentService residentService;

    // 1. Lấy danh sách tất cả cư dân
    @GetMapping
    public List<Resident> getAllResidents() {
        return residentService.getAllResidents();
    }

    // 2. Lấy chi tiết cư dân theo ID
    @GetMapping("/{id}")
    public ResponseEntity<Resident> getResidentById(@PathVariable Long id) {
        return residentService.getResidentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // 3. Thêm mới cư dân
    @PostMapping
    public ResponseEntity<?> createResident(@RequestBody Map<String, Object> payload) {
        try {
            Resident resident = new Resident();
            resident.setFullName((String) payload.get("fullName"));

            if (payload.get("dateOfBirth") != null && !payload.get("dateOfBirth").toString().isBlank()) {
                resident.setDateOfBirth(LocalDate.parse(payload.get("dateOfBirth").toString()));
            }
            resident.setGender((String) payload.get("gender"));
            resident.setPhoneNumber((String) payload.get("phoneNumber"));
            resident.setIdCardNumber((String) payload.get("idCardNumber"));

            Resident savedResident = residentService.createResident(resident);
            return ResponseEntity.ok(savedResident);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 4. Cập nhật thông tin cư dân
    @PutMapping("/{id}")
    public ResponseEntity<?> updateResident(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        try {
            Resident residentDetails = new Resident();
            residentDetails.setFullName((String) payload.get("fullName"));

            if (payload.get("dateOfBirth") != null && !payload.get("dateOfBirth").toString().isBlank()) {
                residentDetails.setDateOfBirth(LocalDate.parse(payload.get("dateOfBirth").toString()));
            }
            residentDetails.setGender((String) payload.get("gender"));
            residentDetails.setPhoneNumber((String) payload.get("phoneNumber"));
            residentDetails.setIdCardNumber((String) payload.get("idCardNumber"));

            Resident updated = residentService.updateResident(id, residentDetails);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // 5. Xóa cư dân
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteResident(@PathVariable Long id) {
        try {
            residentService.deleteResident(id);
            return ResponseEntity.ok(Map.of("message", "Xóa cư dân thành công!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}