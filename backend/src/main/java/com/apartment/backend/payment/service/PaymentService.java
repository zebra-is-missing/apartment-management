package com.apartment.backend.payment.service;

import com.apartment.backend.payment.dto.ApartmentFeeResponse;
import com.apartment.backend.payment.dto.PaymentStatisticsResponse;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;

import java.math.BigDecimal;
import java.util.List;

public interface PaymentService {

    Payment confirmPayment(
            Long apartmentId,
            List<Long> apartmentFeeIds,
            Payment.PaymentMethod paymentMethod,
            Long receivedBy
    );

    Payment confirmPayment(Long apartmentId, List<Long> apartmentFeeIds,
                           Payment.PaymentMethod paymentMethod, Long receivedBy, BigDecimal expectedTotal);

    Payment getPaymentById(Long paymentId);

    List<Payment> getPaymentsByApartmentId(Long apartmentId);

    List<Payment> getPaymentsByReceivedBy(Long receivedBy);

    List<PaymentDetail> getPaymentDetailsByPaymentId(Long paymentId);

    List<ApartmentFeeResponse> getApartmentFeesByApartmentId(Long apartmentId);

    PaymentStatisticsResponse getPaymentStatistics();
}
