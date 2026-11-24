package com.apartment.backend.resident.service;

import com.apartment.backend.resident.entity.Resident;
import com.apartment.backend.resident.repository.ResidentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ResidentService {

    @Autowired
    private ResidentRepository residentRepository;

    // 1. Lấy toàn bộ danh sách cư dân
    public List<Resident> getAllResidents() {
        return residentRepository.findAll();
    }

    // 2. Lấy thông tin cư dân theo ID
    public Optional<Resident> getResidentById(Long id) {
        return residentRepository.findById(id);
    }

    // 3. Thêm mới cư dân
    public Resident createResident(Resident resident) {
        if (resident.getIdCardNumber() != null && !resident.getIdCardNumber().isBlank()
                && residentRepository.existsByIdCardNumber(resident.getIdCardNumber())) {
            throw new RuntimeException("Số định danh đã tồn tại: " + resident.getIdCardNumber());
        }
        return residentRepository.save(resident);
    }

    // 4. Cập nhật thông tin cư dân
    public Resident updateResident(Long id, Resident residentDetails) {
        Resident resident = residentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cư dân với ID: " + id));

        resident.setFullName(residentDetails.getFullName());
        resident.setDateOfBirth(residentDetails.getDateOfBirth());
        resident.setGender(residentDetails.getGender());
        resident.setPhoneNumber(residentDetails.getPhoneNumber());
        resident.setIdCardNumber(residentDetails.getIdCardNumber());

        return residentRepository.save(resident);
    }

    // 5. Xóa cư dân
    public void deleteResident(Long id) {
        if (!residentRepository.existsById(id)) {
            throw new RuntimeException("Không tìm thấy cư dân để xóa với ID: " + id);
        }
        residentRepository.deleteById(id);
    }
}