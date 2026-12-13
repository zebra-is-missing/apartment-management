package com.apartment.backend.fee.repository;

import com.apartment.backend.fee.entity.ApartmentFee;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ApartmentFeeRepository
        extends JpaRepository<ApartmentFee, Long> {

    // ===== FEE MODULE =====

    List<ApartmentFee> findByApartmentId(Long apartmentId);

    List<ApartmentFee> findByFeeId(Long feeId);

    List<ApartmentFee> findByFeeIdAndApartmentIdOrderByApartmentFeeId(Long feeId, Long apartmentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select af from ApartmentFee af
        where af.apartmentId = :apartmentId and af.feeId = :feeId and af.feePeriod = :period
        order by af.apartmentFeeId
        """)
    List<ApartmentFee> findParkingForUpdate(@Param("feeId") Long feeId, @Param("apartmentId") Long apartmentId,
                                            @Param("period") String period);

    List<ApartmentFee> findByFeePeriod(String feePeriod);

    List<ApartmentFee> findByPaymentStatus(String paymentStatus);

    boolean existsByApartmentIdAndFeeIdAndFeePeriod(
            Long apartmentId,
            Long feeId,
            String feePeriod
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select af from ApartmentFee af where af.feeId = :feeId and af.apartmentId in :ids order by af.apartmentFeeId")
    List<ApartmentFee> findForFundAndApartmentsForUpdate(@Param("feeId") Long feeId,
            @Param("ids") java.util.Collection<Long> ids);

    @Query(value = "select count(*) from fees where fee_id = :feeId and fee_code = 'DONATION'", nativeQuery = true)
    long countDonationFee(@Param("feeId") Long feeId);

    @Query(value = "select count(*) from payment_details where apartment_fee_id = :id", nativeQuery = true)
    long countPaymentDetails(@Param("id") Long id);

    // ===== PAYMENT MODULE =====

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT af FROM ApartmentFee af
        WHERE af.apartmentFeeId IN :ids
        ORDER BY af.apartmentFeeId
        """)
    List<ApartmentFee> findAllByIdsForUpdate(
            @Param("ids") List<Long> ids
    );

    @Query("""
        SELECT COALESCE(SUM(af.amountDue), 0)
        FROM ApartmentFee af
        """)
    BigDecimal sumTotalAmountDue();

    @Query("""
        SELECT COALESCE(SUM(af.amountDue), 0)
        FROM ApartmentFee af
        WHERE af.paymentStatus = :status
        """)
    BigDecimal sumAmountDueByStatus(
            @Param("status") String status
    );
}
