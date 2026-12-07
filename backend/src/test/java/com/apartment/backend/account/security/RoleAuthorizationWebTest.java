package com.apartment.backend.account.security;

import com.apartment.backend.account.controller.AccountController;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.service.AccountService;
import com.apartment.backend.apartment.controller.ApartmentController;
import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.service.ApartmentService;
import com.apartment.backend.common.exception.GlobalExceptionHandler;
import com.apartment.backend.fee.controller.ApartmentFeeController;
import com.apartment.backend.fee.controller.FeeController;
import com.apartment.backend.fee.dto.FeeResponse;
import com.apartment.backend.fee.service.ApartmentFeeService;
import com.apartment.backend.fee.service.FeeService;
import com.apartment.backend.payment.controller.PaymentController;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.service.PaymentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({
        AccountController.class,
        ApartmentController.class,
        FeeController.class,
        ApartmentFeeController.class,
        PaymentController.class
})
@Import({GlobalExceptionHandler.class, AuthTokenService.class, AuthWebConfig.class})
@TestPropertySource(properties = "app.auth.enabled=true")
class RoleAuthorizationWebTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuthTokenService tokenService;

    @MockitoBean
    private AccountService accountService;

    @MockitoBean
    private ApartmentService apartmentService;

    @MockitoBean
    private FeeService feeService;

    @MockitoBean
    private ApartmentFeeService apartmentFeeService;

    @MockitoBean
    private PaymentService paymentService;

    private String adminToken;
    private String collectorToken;

    @BeforeEach
    void setUp() {
        Account admin = new Account();
        ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setUsername("bqt_admin");
        admin.setFullName("Ban Quan Tri");
        admin.setEmail("admin@bluemoon.vn");
        admin.setRole(RoleConstants.ADMIN);

        Account collector = new Account();
        ReflectionTestUtils.setField(collector, "id", 2L);
        collector.setUsername("collector_1");
        collector.setFullName("Nguoi Thu Tien");
        collector.setEmail("collector@bluemoon.vn");
        collector.setRole(RoleConstants.COLLECTOR);

        adminToken = tokenService.createToken(admin);
        collectorToken = tokenService.createToken(collector);
    }

    @Test
    void unauthenticatedRequestsShouldReturn401() throws Exception {
        mockMvc.perform(get("/api/apartments"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void collectorCanReadDataAndCollectPaymentsButCannotMutateMasterData() throws Exception {
        when(apartmentService.getAll()).thenReturn(List.of());
        when(feeService.getAllFees()).thenReturn(List.of());
        when(apartmentFeeService.getAllApartmentFees()).thenReturn(List.of());

        Payment payment = new Payment();
        payment.setPaymentId(10L);
        payment.setApartmentId(1L);
        payment.setTotalAmount(new BigDecimal("100000.00"));
        payment.setPaymentMethod(Payment.PaymentMethod.CASH);
        payment.setPaidAt(LocalDateTime.now());
        payment.setReceivedBy(2L);
        when(paymentService.confirmPayment(any(), any(), any(), any())).thenReturn(payment);

        // Allowed: GET endpoints
        mockMvc.perform(get("/api/apartments").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/fees").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/apartment-fees").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isOk());

        // Allowed: collecting payment
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apartmentId\":1,\"apartmentFeeIds\":[5],\"paymentMethod\":\"CASH\",\"receivedBy\":2}"))
                .andExpect(status().isCreated());

        // Forbidden: mutating apartments, fees, apartment-fees
        mockMvc.perform(post("/api/apartments")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apartmentNumber\":\"A101\",\"floor\":1,\"area\":60,\"apartmentType\":\"2BR\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/apartments/1")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apartmentNumber\":\"A101\",\"floor\":1,\"area\":60,\"apartmentType\":\"2BR\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/apartments/1")
                        .header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/fees")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"feeName\":\"Phi test\",\"feeCategory\":\"MANDATORY\",\"calculationType\":\"FIXED\",\"unitPrice\":50000}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/fees/1")
                        .header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/apartment-fees")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apartmentId\":1,\"feeId\":1,\"feePeriod\":\"2026-12\",\"amountDue\":50000,\"dueDate\":\"2026-12-20\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/apartment-fees/1")
                        .header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanPerformAllMutations() throws Exception {
        Apartment apt = new Apartment();
        apt.setApartmentNumber("A101");
        when(apartmentService.create(any())).thenReturn(apt);
        when(feeService.createFee(any())).thenReturn(
                new FeeResponse(1L, "Phi dich vu", "MANDATORY", "FIXED", new BigDecimal("50000"), true, "")
        );

        mockMvc.perform(post("/api/apartments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"apartmentNumber\":\"A101\",\"floor\":1,\"area\":60,\"apartmentType\":\"2BR\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/fees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"feeName\":\"Phi dich vu\",\"feeCategory\":\"MANDATORY\",\"calculationType\":\"FIXED\",\"unitPrice\":50000}"))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/apartment-fees/1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }
}
