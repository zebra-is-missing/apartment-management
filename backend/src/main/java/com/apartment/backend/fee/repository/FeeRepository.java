package com.apartment.backend.fee.repository;

import com.apartment.backend.fee.entity.Fee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeeRepository extends JpaRepository<Fee, Long> {

    // Tìm loại phí theo tên
    List<Fee> findByFeeNameContainingIgnoreCase(String feeName);

    // Lấy danh sách loại phí đang hoạt động
    List<Fee> findByIsActive(Boolean isActive);

    // Kiểm tra tên loại phí đã tồn tại chưa
    boolean existsByFeeNameIgnoreCase(String feeName);
}