package com.apartment.backend.account.security;

import com.apartment.backend.account.controller.AccountController;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.repository.AccountRepository;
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
import com.apartment.backend.resident.controller.ResidenceDeclarationController;
import com.apartment.backend.resident.controller.ResidentController;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentResponse;
import com.apartment.backend.resident.service.ResidentService;
import com.apartment.backend.resident.repository.ResidenceDeclarationRepository;
import com.apartment.backend.resident.repository.ResidentRepository;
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
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({
        AccountController.class,
        ApartmentController.class,
        FeeController.class,
        ApartmentFeeController.class,
        PaymentController.class,
        ResidenceDeclarationController.class,
        ResidentController.class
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
    private AccountRepository accountRepository;

    @MockitoBean
    private ApartmentService apartmentService;

    @MockitoBean
    private FeeService feeService;

    @MockitoBean
    private ApartmentFeeService apartmentFeeService;

    @MockitoBean
    private PaymentService paymentService;

    @MockitoBean
    private ResidenceDeclarationRepository declarations;

    @MockitoBean
    private ResidentRepository residents;

    @MockitoBean
    private ResidentService residentService;

    private String adminToken;
    private String collectorToken;

    @BeforeEach
    void setUp() {
        Account admin = new Account();
        ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setUsername("bqt_admin");
        admin.setFullName("Ban Quan Tri");
        admin.setEmail("admin@bluemoon.vn");
        admin.setRole(RoleConstants.VERIFIED_ADMIN);

        Account collector = new Account();
        ReflectionTestUtils.setField(collector, "id", 2L);
        collector.setUsername("collector_1");
        collector.setFullName("Nguoi Thu Tien");
        collector.setEmail("collector@bluemoon.vn");
        collector.setRole(RoleConstants.COLLECTOR);

        admin.setStatus("ACTIVE");
        collector.setStatus("ACTIVE");
        when(accountRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(accountRepository.findById(2L)).thenReturn(Optional.of(collector));
        adminToken = tokenService.createToken(admin);
        collectorToken = tokenService.createToken(collector);
    }

    @Test
    void signedInCollectorCanActivateFirstAdminAndReceivesNewSession() throws Exception {
        Account collector = accountRepository.findById(2L).orElseThrow();
        when(accountService.setupFirstAdmin(2L, "valid-code")).thenAnswer(call -> {
            collector.setRole(RoleConstants.VERIFIED_ADMIN);
            return collector;
        });
        String body = "{\"code\":\"valid-code\"}";

        mockMvc.perform(put("/api/auth/me/admin-setup")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/auth/me/admin-setup")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.account.role").value("ADMIN"))
                .andExpect(jsonPath("$.token").isNotEmpty());

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void collectorCannotListAccountsButCanUpdateOwnProfile() throws Exception {
        mockMvc.perform(get("/api/auth/accounts").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/auth/me")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void collectorCannotReadDeclarationsButAdminCanManageThem() throws Exception {
        when(residents.existsById(1L)).thenReturn(true);
        when(declarations.findByResidentIdOrderByStartDateDescIdDesc(1L)).thenReturn(List.of());
        when(declarations.save(any())).thenAnswer(call -> call.getArgument(0));

        String body = """
                {"type":"TEMPORARY_ABSENCE","startDate":"2026-12-07",
                 "endDate":"2026-12-12","destinationAddress":"Hà Nội"}
                """;

        mockMvc.perform(get("/api/residents/1/declarations").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/residents/1/declarations").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/residents/1/declarations")
                        .header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/residents/1/declarations")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("TEMPORARY_ABSENCE"));

        mockMvc.perform(post("/api/residents/1/declarations")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(body.replace("2026-12-12", "2026-12-01")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void collectorReceivesResidentNameButNoPrivateIdentifiers() throws Exception {
        ResidentResponse row = new ResidentResponse(6L, "Resident", null, null, "0900000000",
                "123456789", null, List.of(), 3L, "A301", true, null, null, null, "RESIDING");
        when(residentService.getResidentById(6L)).thenReturn(Optional.of(row));

        mockMvc.perform(get("/api/residents/6").header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Resident"))
                .andExpect(jsonPath("$.idCardNumber").doesNotExist())
                .andExpect(jsonPath("$.phoneNumber").doesNotExist());
        mockMvc.perform(get("/api/residents/6").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idCardNumber").value("123456789"));
    }

    @Test
    void changingCredentialsInvalidatesExistingToken() throws Exception {
        Account admin = accountRepository.findById(1L).orElseThrow();
        admin.setPasswordHash("new-password-hash");

        mockMvc.perform(get("/api/auth/accounts").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isUnauthorized());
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
    void residenceEventsRequireAdminForReadingAndRecording() throws Exception {
        String path = "/api/residents/6/residence-events";
        String birth = "{\"type\":\"BIRTH\",\"date\":\"2020-01-01\"}";

        mockMvc.perform(get(path).header("Authorization", "Bearer " + collectorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(path).header("Authorization", "Bearer " + collectorToken)
                        .contentType(MediaType.APPLICATION_JSON).content(birth))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(path).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(post(path).header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content(birth))
                .andExpect(status().isOk());
    }

    @Test
    void adminCanPerformAllMutations() throws Exception {
        Apartment apt = new Apartment();
        apt.setApartmentNumber("A101");
        when(apartmentService.create(any())).thenReturn(apt);
        when(feeService.createFee(any())).thenReturn(
                new FeeResponse(1L, "Phi dich vu", "MANDATORY", "FIXED", new BigDecimal("50000"), true, "",
                        null, null, null, null, "OPEN")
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
