package com.apartment.backend.payment.controller;

import com.apartment.backend.payment.dto.ApartmentFeeResponse;
import com.apartment.backend.payment.dto.ConfirmPaymentRequest;
import com.apartment.backend.payment.dto.PaymentDetailResponse;
import com.apartment.backend.payment.dto.PaymentResponse;
import com.apartment.backend.payment.dto.PaymentStatisticsResponse;
import com.apartment.backend.payment.dto.PaymentWithDetailsResponse;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.payment.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import com.apartment.backend.account.security.CurrentActor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/payments")
    public ResponseEntity<PaymentResponse> confirmPayment(@Valid @RequestBody ConfirmPaymentRequest request, HttpServletRequest http) {
        Long actor = CurrentActor.id(http);
        Payment payment = request.getExpectedTotal() == null
                ? paymentService.confirmPayment(request.getApartmentId(), request.getApartmentFeeIds(),
                    request.getPaymentMethod(), actor)
                : paymentService.confirmPayment(request.getApartmentId(), request.getApartmentFeeIds(),
                    request.getPaymentMethod(), actor, request.getExpectedTotal());

        return ResponseEntity.status(HttpStatus.CREATED).body(toPaymentResponse(payment));
    }

    @GetMapping("/payments/{id}")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable Long id) {
        Payment payment = paymentService.getPaymentById(id);
        return ResponseEntity.ok(toPaymentResponse(payment));
    }

    @GetMapping("/payments/apartment/{apartmentId}")
    public ResponseEntity<List<PaymentResponse>> getPaymentsByApartmentId(@PathVariable Long apartmentId) {
        List<Payment> payments = paymentService.getPaymentsByApartmentId(apartmentId);
        return ResponseEntity.ok(toPaymentResponses(payments));
    }

    @GetMapping("/payments/received-by/{receivedBy}")
    public ResponseEntity<List<PaymentResponse>> getPaymentsByReceivedBy(@PathVariable Long receivedBy) {
        List<Payment> payments = paymentService.getPaymentsByReceivedBy(receivedBy);
        return ResponseEntity.ok(toPaymentResponses(payments));
    }

    @GetMapping("/payments/{id}/details")
    public ResponseEntity<PaymentWithDetailsResponse> getPaymentDetails(@PathVariable Long id) {
        Payment payment = paymentService.getPaymentById(id);
        List<PaymentDetail> paymentDetails = paymentService.getPaymentDetailsByPaymentId(id);

        PaymentWithDetailsResponse response = new PaymentWithDetailsResponse(
                payment.getPaymentId(),
                payment.getApartmentId(),
                payment.getTotalAmount(),
                payment.getPaymentMethod(),
                payment.getPaidAt(),
                payment.getReceivedBy(),
                toPaymentDetailResponses(paymentDetails)
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/payments/statistics")
    public ResponseEntity<PaymentStatisticsResponse> getPaymentStatistics() {
        return ResponseEntity.ok(paymentService.getPaymentStatistics());
    }

    private PaymentResponse toPaymentResponse(Payment payment) {
        return new PaymentResponse(
                payment.getPaymentId(),
                payment.getApartmentId(),
                payment.getTotalAmount(),
                payment.getPaymentMethod(),
                payment.getPaidAt(),
                payment.getReceivedBy()
        );
    }

    private List<PaymentResponse> toPaymentResponses(List<Payment> payments) {
        return payments.stream()
                .map(this::toPaymentResponse)
                .toList();
    }

    private PaymentDetailResponse toPaymentDetailResponse(PaymentDetail paymentDetail) {
        return new PaymentDetailResponse(
                paymentDetail.getPaymentDetailId(),
                paymentDetail.getPaymentId(),
                paymentDetail.getApartmentFeeId(),
                paymentDetail.getAmountPaid()
        );
    }

    private List<PaymentDetailResponse> toPaymentDetailResponses(List<PaymentDetail> paymentDetails) {
        return paymentDetails.stream()
                .map(this::toPaymentDetailResponse)
                .toList();
    }
}
