package com.apartment.backend.payment.controller;

import com.apartment.backend.common.exception.GlobalExceptionHandler;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.payment.service.PaymentService;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PaymentController.class)
@Import(GlobalExceptionHandler.class)
@TestPropertySource(properties = "app.auth.enabled=false")
class PaymentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private PaymentService paymentService;

    @Test
    void shouldCreatePaymentSuccessfully() throws Exception {
        Map<String, Object> request = buildCreateRequestBody(1L, List.of(10L, 20L), "BANK_TRANSFER", 7L);

        Payment payment = createPayment(
                101L,
                1L,
                new BigDecimal("150.00"),
                Payment.PaymentMethod.BANK_TRANSFER,
                LocalDateTime.of(2024, 1, 15, 10, 30, 0),
                7L
        );

        when(paymentService.confirmPayment(1L, List.of(10L, 20L), Payment.PaymentMethod.BANK_TRANSFER, 7L))
                .thenReturn(payment);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentId").value(101))
                .andExpect(jsonPath("$.apartmentId").value(1))
                .andExpect(jsonPath("$.totalAmount").value(150.00))
                .andExpect(jsonPath("$.paymentMethod").value("BANK_TRANSFER"))
                .andExpect(jsonPath("$.paidAt").exists())
                .andExpect(jsonPath("$.receivedBy").value(7));

        verify(paymentService).confirmPayment(1L, List.of(10L, 20L), Payment.PaymentMethod.BANK_TRANSFER, 7L);
    }

    @Test
    void shouldReturnBadRequestWhenApartmentIdIsNull() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(null, List.of(10L, 20L), "BANK_TRANSFER", 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.path").value("/api/payments"))
                .andExpect(jsonPath("$.validationErrors.apartmentId").value("apartmentId must not be null."));
    }

    @Test
    void shouldReturnBadRequestWhenApartmentIdIsZero() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(0L, List.of(10L, 20L), "BANK_TRANSFER", 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.apartmentId").value("apartmentId must be greater than 0."));
    }

    @Test
    void shouldReturnBadRequestWhenApartmentIdIsNegative() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(-5L, List.of(10L, 20L), "BANK_TRANSFER", 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.apartmentId").value("apartmentId must be greater than 0."));
    }

    @Test
    void shouldReturnBadRequestWhenReceivedByIsNull() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(10L, 20L), "BANK_TRANSFER", null);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.receivedBy").value("receivedBy must not be null."));
    }

    @Test
    void shouldReturnBadRequestWhenReceivedByIsZero() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(10L, 20L), "BANK_TRANSFER", 0L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.receivedBy").value("receivedBy must be greater than 0."));
    }

    @Test
    void shouldReturnBadRequestWhenReceivedByIsNegative() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(10L, 20L), "BANK_TRANSFER", -2L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.receivedBy").value("receivedBy must be greater than 0."));
    }

    @Test
    void shouldReturnBadRequestWhenApartmentFeeIdsAreEmpty() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(), "BANK_TRANSFER", 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.apartmentFeeIds").value("apartmentFeeIds must not be empty."));
    }

    @Test
    void shouldReturnBadRequestWhenApartmentFeeIdsContainNullElement() throws Exception {
        List<Long> apartmentFeeIds = new ArrayList<>();
        apartmentFeeIds.add(null);
        apartmentFeeIds.add(20L);

        Map<String, Object> body = buildCreateRequestBody(1L, apartmentFeeIds, "BANK_TRANSFER", 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors['apartmentFeeIds[0]']").value("apartmentFeeIds entries must not be null."));
    }

    @Test
    void shouldReturnBadRequestWhenApartmentFeeIdsContainNonPositiveValue() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(0L, 20L), "BANK_TRANSFER", 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors['apartmentFeeIds[0]']").value("apartmentFeeIds entries must be greater than 0."));
    }

    @Test
    void shouldReturnBadRequestWhenPaymentMethodIsNull() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(10L, 20L), null, 7L);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.validationErrors.paymentMethod").value("paymentMethod must not be null."));
    }

    @Test
    void shouldReturnBadRequestWhenServiceThrowsIllegalArgumentException() throws Exception {
        Map<String, Object> body = buildCreateRequestBody(1L, List.of(10L, 20L), "BANK_TRANSFER", 7L);

        when(paymentService.confirmPayment(1L, List.of(10L, 20L), Payment.PaymentMethod.BANK_TRANSFER, 7L))
                .thenThrow(new IllegalArgumentException("Payment request is invalid."));

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Payment request is invalid."))
                .andExpect(jsonPath("$.validationErrors").isMap());
    }

    @Test
    void shouldReturnPaymentWhenFoundById() throws Exception {
        Payment payment = createPayment(
                8L,
                3L,
                new BigDecimal("1200.00"),
                Payment.PaymentMethod.CASH,
                LocalDateTime.of(2024, 2, 14, 9, 15, 0),
                11L
        );

        when(paymentService.getPaymentById(8L)).thenReturn(payment);

        mockMvc.perform(get("/api/payments/{id}", 8L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentId").value(8))
                .andExpect(jsonPath("$.apartmentId").value(3))
                .andExpect(jsonPath("$.totalAmount").value(1200.00))
                .andExpect(jsonPath("$.paymentMethod").value("CASH"))
                .andExpect(jsonPath("$.receivedBy").value(11));
    }

    @Test
    void shouldReturnNotFoundWhenPaymentDoesNotExist() throws Exception {
        when(paymentService.getPaymentById(999L)).thenThrow(new NoSuchElementException("Payment not found."));

        mockMvc.perform(get("/api/payments/{id}", 999L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Payment not found."))
                .andExpect(jsonPath("$.path").value("/api/payments/999"));
    }

    @Test
    void shouldReturnPaymentListForApartmentId() throws Exception {
        Payment payment1 = createPayment(
                21L,
                5L,
                new BigDecimal("500.00"),
                Payment.PaymentMethod.CASH,
                LocalDateTime.of(2024, 3, 1, 8, 0, 0),
                9L
        );
        Payment payment2 = createPayment(
                22L,
                5L,
                new BigDecimal("750.00"),
                Payment.PaymentMethod.BANK_TRANSFER,
                LocalDateTime.of(2024, 3, 2, 9, 30, 0),
                9L
        );

        when(paymentService.getPaymentsByApartmentId(5L)).thenReturn(List.of(payment1, payment2));

        mockMvc.perform(get("/api/payments/apartment/{apartmentId}", 5L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].paymentId").value(21))
                .andExpect(jsonPath("$[0].apartmentId").value(5))
                .andExpect(jsonPath("$[1].paymentId").value(22))
                .andExpect(jsonPath("$[1].paymentMethod").value("BANK_TRANSFER"));
    }

    @Test
    void shouldReturnEmptyListWhenNoPaymentsForApartment() throws Exception {
        when(paymentService.getPaymentsByApartmentId(99L)).thenReturn(List.of());

        mockMvc.perform(get("/api/payments/apartment/{apartmentId}", 99L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", org.hamcrest.Matchers.hasSize(0)));
    }

    @Test
    void shouldReturnPaymentsForReceivedBy() throws Exception {
        Payment payment1 = createPayment(
                40L,
                12L,
                new BigDecimal("220.00"),
                Payment.PaymentMethod.CASH,
                LocalDateTime.of(2024, 4, 10, 11, 0, 0),
                2L
        );
        Payment payment2 = createPayment(
                41L,
                13L,
                new BigDecimal("980.00"),
                Payment.PaymentMethod.BANK_TRANSFER,
                LocalDateTime.of(2024, 4, 11, 12, 15, 0),
                2L
        );

        when(paymentService.getPaymentsByReceivedBy(2L)).thenReturn(List.of(payment1, payment2));

        mockMvc.perform(get("/api/payments/received-by/{receivedBy}", 2L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].paymentId").value(40))
                .andExpect(jsonPath("$[0].receivedBy").value(2))
                .andExpect(jsonPath("$[1].paymentId").value(41))
                .andExpect(jsonPath("$[1].receivedBy").value(2));
    }

    @Test
    void shouldReturnPaymentDetailsWhenPaymentExists() throws Exception {
        Payment payment = createPayment(
                50L,
                7L,
                new BigDecimal("350.00"),
                Payment.PaymentMethod.BANK_TRANSFER,
                LocalDateTime.of(2024, 5, 1, 15, 45, 0),
                4L
        );
        PaymentDetail detail1 = createDetail(1L, 50L, 301L, new BigDecimal("200.00"));
        PaymentDetail detail2 = createDetail(2L, 50L, 302L, new BigDecimal("150.00"));

        when(paymentService.getPaymentById(50L)).thenReturn(payment);
        when(paymentService.getPaymentDetailsByPaymentId(50L)).thenReturn(List.of(detail1, detail2));

        mockMvc.perform(get("/api/payments/{id}/details", 50L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentId").value(50))
                .andExpect(jsonPath("$.apartmentId").value(7))
                .andExpect(jsonPath("$.details[0].paymentDetailId").value(1))
                .andExpect(jsonPath("$.details[0].apartmentFeeId").value(301))
                .andExpect(jsonPath("$.details[0].amountPaid").value(200.00))
                .andExpect(jsonPath("$.details[1].paymentDetailId").value(2))
                .andExpect(jsonPath("$.details[1].apartmentFeeId").value(302))
                .andExpect(jsonPath("$.details[1].amountPaid").value(150.00));
    }

    @Test
    void shouldReturnNotFoundWhenPaymentDetailsLookupMissing() throws Exception {
        when(paymentService.getPaymentById(500L)).thenThrow(new NoSuchElementException("Payment not found."));

        mockMvc.perform(get("/api/payments/{id}/details", 500L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Payment not found."));
    }

    private Map<String, Object> buildCreateRequestBody(Long apartmentId, List<Long> apartmentFeeIds, String paymentMethod, Long receivedBy) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("apartmentId", apartmentId);
        body.put("apartmentFeeIds", apartmentFeeIds);
        body.put("paymentMethod", paymentMethod);
        body.put("receivedBy", receivedBy);
        return body;
    }

    private Payment createPayment(Long paymentId,
                                 Long apartmentId,
                                 BigDecimal totalAmount,
                                 Payment.PaymentMethod paymentMethod,
                                 LocalDateTime paidAt,
                                 Long receivedBy) {
        Payment payment = new Payment();
        payment.setPaymentId(paymentId);
        payment.setApartmentId(apartmentId);
        payment.setTotalAmount(totalAmount);
        payment.setPaymentMethod(paymentMethod);
        payment.setPaidAt(paidAt);
        payment.setReceivedBy(receivedBy);
        return payment;
    }

    private PaymentDetail createDetail(Long paymentDetailId,
                                      Long paymentId,
                                      Long apartmentFeeId,
                                      BigDecimal amountPaid) {
        PaymentDetail paymentDetail = new PaymentDetail();
        paymentDetail.setPaymentDetailId(paymentDetailId);
        paymentDetail.setPaymentId(paymentId);
        paymentDetail.setApartmentFeeId(apartmentFeeId);
        paymentDetail.setAmountPaid(amountPaid);
        return paymentDetail;
    }
}
