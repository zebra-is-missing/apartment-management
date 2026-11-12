package com.apartment.backend.payment.repository;

import com.apartment.backend.payment.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByApartmentIdOrderByPaidAtDesc(Long apartmentId);

    List<Payment> findByReceivedByOrderByPaidAtDesc(Long receivedBy);
}
