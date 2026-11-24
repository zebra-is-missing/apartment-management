package com.apartment.backend.resident.repository;

import com.apartment.backend.resident.entity.Resident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ResidentRepository extends JpaRepository<Resident, Long> {

    // Kiểm tra xem số định danh (cột national_id) đã tồn tại trong hệ thống chưa
    boolean existsByIdCardNumber(String idCardNumber);
}