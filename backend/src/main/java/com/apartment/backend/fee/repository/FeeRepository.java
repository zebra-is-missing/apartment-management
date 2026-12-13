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
    java.util.Optional<Fee> findFirstByFeeCodeAndFeeNameIgnoreCaseOrderByFeeIdAsc(String feeCode, String feeName);
    java.util.Optional<Fee> findByFeeCodeAndFeePeriod(String feeCode, String feePeriod);

    boolean existsByFeeCodeAndFeePeriod(String feeCode, String feePeriod);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select f from Fee f where f.feeId = :id")
    java.util.Optional<Fee> findForUpdate(@org.springframework.data.repository.query.Param("id") Long id);
}
