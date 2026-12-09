package com.apartment.backend.fee.repository;

import com.apartment.backend.fee.entity.ApartmentFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApartmentFeeRepository
        extends JpaRepository<ApartmentFee, Long> {

    List<ApartmentFee> findByApartmentId(Long apartmentId);

    List<ApartmentFee> findByFeeId(Long feeId);

    List<ApartmentFee> findByFeePeriod(String feePeriod);

    List<ApartmentFee> findByPaymentStatus(String paymentStatus);

    boolean existsByApartmentIdAndFeeIdAndFeePeriod(
            Long apartmentId,
            Long feeId,
            String feePeriod
    );
}