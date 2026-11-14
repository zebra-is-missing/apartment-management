package com.apartment.backend.payment.repository;

import com.apartment.backend.payment.entity.ApartmentFee;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface ApartmentFeeRepository extends JpaRepository<ApartmentFee, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT af FROM ApartmentFee af WHERE af.apartmentFeeId IN :ids")
    List<ApartmentFee> findAllByIdsForUpdate(@Param("ids") List<Long> ids);

    List<ApartmentFee> findByApartmentId(Long apartmentId);

    @Query("SELECT COALESCE(SUM(af.amountDue), 0) FROM ApartmentFee af")
    BigDecimal sumTotalAmountDue();

    @Query("SELECT COALESCE(SUM(af.amountDue), 0) FROM ApartmentFee af WHERE af.paymentStatus = :status")
    BigDecimal sumAmountDueByStatus(@Param("status") ApartmentFee.PaymentStatus status);
}
