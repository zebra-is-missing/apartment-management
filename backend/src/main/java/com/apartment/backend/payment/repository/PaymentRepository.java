package com.apartment.backend.payment.repository;

import com.apartment.backend.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    String ACTIVE_PAYMENTS = """
        SELECT p.* FROM payments p WHERE NOT EXISTS (
            SELECT 1 FROM fee_correction_audit a
            WHERE a.action_type = 'CANCEL_PAYMENT' AND a.original_id = p.payment_id
        )
        """;

    @Query(value = ACTIVE_PAYMENTS + " AND p.payment_id = :id", nativeQuery = true)
    Optional<Payment> findActiveById(Long id);

    @Query(value = ACTIVE_PAYMENTS + " AND p.apartment_id = :apartmentId ORDER BY p.paid_at DESC", nativeQuery = true)
    List<Payment> findByApartmentIdOrderByPaidAtDesc(Long apartmentId);

    @Query(value = ACTIVE_PAYMENTS + " AND p.received_by = :receivedBy ORDER BY p.paid_at DESC", nativeQuery = true)
    List<Payment> findByReceivedByOrderByPaidAtDesc(Long receivedBy);
}
