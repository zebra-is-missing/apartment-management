package com.apartment.backend.fee.repository;

import com.apartment.backend.fee.entity.ApartmentFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApartmentFeeRepository
        extends JpaRepository<ApartmentFee, Long> {

    // Lấy danh sách khoản thu của một căn hộ
    List<ApartmentFee> findByApartmentId(Long apartmentId);

    // Lấy danh sách khoản thu theo loại phí
    List<ApartmentFee> findByFeeId(Long feeId);

    // Lấy danh sách khoản thu theo kỳ
    List<ApartmentFee> findByFeePeriod(String feePeriod);

    // Lấy danh sách khoản thu theo trạng thái
    List<ApartmentFee> findByPaymentStatus(String paymentStatus);

    // Kiểm tra khoản thu đã tồn tại chưa
    boolean existsByApartmentIdAndFeeIdAndFeePeriod(
            Long apartmentId,
            Long feeId,
            String feePeriod
    );
}