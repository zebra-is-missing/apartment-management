package com.apartment.backend.payment.repository;

import com.apartment.backend.payment.entity.PaymentDetail;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentDetailRepository extends JpaRepository<PaymentDetail, Long> {

    List<PaymentDetail> findByPaymentId(Long paymentId);

    boolean existsByApartmentFeeId(Long apartmentFeeId);
}
