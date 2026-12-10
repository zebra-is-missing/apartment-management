package com.apartment.backend.resident.repository;

import com.apartment.backend.resident.entity.Resident;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ResidentRepository extends JpaRepository<Resident, Long> {

    // Kiểm tra xem số định danh (cột national_id) đã tồn tại trong hệ thống chưa
    boolean existsByIdCardNumber(String idCardNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select resident from Resident resident where resident.id = :id")
    Optional<Resident> findForUpdate(@Param("id") Long id);
}
