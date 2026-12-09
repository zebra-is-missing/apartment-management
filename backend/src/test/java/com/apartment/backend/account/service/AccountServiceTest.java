package com.apartment.backend.account.service;

import com.apartment.backend.account.dto.LoginRequest;
import com.apartment.backend.account.dto.RegisterRequest;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.repository.AccountRepository;
import com.apartment.backend.account.security.RoleConstants;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AccountServiceTest {

    private static final String SETUP_CODE = "test-only-setup-code-123456";

    private AccountRepository repository;
    private PasswordEncoder passwordEncoder;
    private AccountService service;

    @BeforeEach
    void setUp() {
        repository = mock(AccountRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        service = new AccountService(repository, passwordEncoder, SETUP_CODE);
    }

    @Test
    void register_shouldAssignSelectedRole() {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("collector01");
        req.setEmail("collector01@example.com");
        req.setPassword("secret1234");
        req.setFullName("Nguyen Van Thu");
        req.setRole("COLLECTOR");

        when(repository.existsByUsername("collector01")).thenReturn(false);
        when(repository.existsByEmail("collector01@example.com")).thenReturn(false);
        when(repository.saveAndFlush(any(Account.class))).thenAnswer(inv -> inv.getArgument(0));

        Account saved = service.register(req);

        assertEquals(RoleConstants.COLLECTOR, saved.getRole());
        assertEquals("PENDING", saved.getStatus());
    }

    @Test
    void register_shouldRejectInvalidRole() {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("badrole01");
        req.setEmail("badrole01@example.com");
        req.setPassword("secret1234");
        req.setFullName("Test User");
        req.setRole("SUPERUSER");

        when(repository.existsByUsername("badrole01")).thenReturn(false);
        when(repository.existsByEmail("badrole01@example.com")).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.register(req));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void publicRegistrationCannotCreateAdmin() {
        RegisterRequest request = new RegisterRequest();
        request.setRole(RoleConstants.ADMIN);

        var error = assertThrows(ResponseStatusException.class, () -> service.register(request));
        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        verifyNoInteractions(repository);
    }

    @Test
    void unverifiedLegacyAdminCannotGrantAccess() {
        Account legacy = new Account();
        org.springframework.test.util.ReflectionTestUtils.setField(legacy, "id", 1L);
        legacy.setStatus("ACTIVE");
        legacy.setRole(RoleConstants.ADMIN);
        when(repository.lockAccounts(java.util.List.of(1L, 2L))).thenReturn(java.util.List.of(legacy));

        var error = assertThrows(ResponseStatusException.class,
                () -> service.updateRole(1L, 2L, RoleConstants.ADMIN));
        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void setupRequiresCorrectCodeAndCanOnlyBeUsedBeforeAnAdminExists() {
        Account applicant = new Account();
        org.springframework.test.util.ReflectionTestUtils.setField(applicant, "id", 1L);
        applicant.setStatus("ACTIVE");
        applicant.setRole(RoleConstants.COLLECTOR);
        when(repository.findFirstByOrderByIdAsc()).thenReturn(Optional.of(applicant));
        when(repository.lockAccounts(java.util.List.of(1L))).thenReturn(java.util.List.of(applicant));
        when(repository.saveAndFlush(applicant)).thenReturn(applicant);

        var invalid = assertThrows(ResponseStatusException.class,
                () -> service.setupFirstAdmin(1L, "wrong-code"));
        assertEquals(HttpStatus.FORBIDDEN, invalid.getStatusCode());

        assertEquals(RoleConstants.VERIFIED_ADMIN, service.setupFirstAdmin(1L, SETUP_CODE).getRole());

        when(repository.existsByRole(RoleConstants.VERIFIED_ADMIN)).thenReturn(true);
        assertFalse(service.isAdminSetupAvailable());
        var consumed = assertThrows(ResponseStatusException.class,
                () -> service.setupFirstAdmin(1L, SETUP_CODE));
        assertEquals(HttpStatus.CONFLICT, consumed.getStatusCode());
        verify(repository).saveAndFlush(applicant);
    }

    @Test
    void pendingAccountNeedsApprovalAndLockEndsAccess() {
        Account admin = new Account();
        org.springframework.test.util.ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setRole(RoleConstants.VERIFIED_ADMIN);
        admin.setStatus("ACTIVE");
        Account staff = new Account();
        org.springframework.test.util.ReflectionTestUtils.setField(staff, "id", 2L);
        staff.setUsername("staff");
        staff.setPasswordHash(passwordEncoder.encode("password01"));
        staff.setStatus("PENDING");
        staff.setRole(RoleConstants.COLLECTOR);
        when(repository.findByUsername("staff")).thenReturn(Optional.of(staff));
        when(repository.lockAccounts(java.util.List.of(1L, 2L))).thenReturn(java.util.List.of(admin, staff));
        when(repository.saveAndFlush(staff)).thenReturn(staff);

        LoginRequest login = new LoginRequest();
        login.setUsername("staff");
        login.setPassword("password01");
        assertEquals(HttpStatus.FORBIDDEN,
                assertThrows(ResponseStatusException.class, () -> service.login(login)).getStatusCode());
        assertEquals("ACTIVE", service.updateStatus(1L, 2L, "ACTIVE").getStatus());
        assertEquals(staff, service.login(login));

        assertEquals("LOCKED", service.updateStatus(1L, 2L, "LOCKED").getStatus());
        assertEquals(HttpStatus.FORBIDDEN,
                assertThrows(ResponseStatusException.class, () -> service.login(login)).getStatusCode());
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.updateStatus(1L, 2L, "ACTIVE")).getStatusCode());
    }

    @Test
    void login_shouldSucceedWhenActorRoleMatches() {
        Account admin = new Account();
        admin.setUsername("admin01");
        admin.setPasswordHash(passwordEncoder.encode("secret1234"));
        admin.setRole(RoleConstants.VERIFIED_ADMIN);
        admin.setStatus("ACTIVE");

        when(repository.findByUsername("admin01")).thenReturn(Optional.of(admin));

        LoginRequest req = new LoginRequest();
        req.setUsername("admin01");
        req.setPassword("secret1234");
        req.setRole(RoleConstants.ADMIN);

        Account loggedIn = service.login(req);
        assertEquals(RoleConstants.VERIFIED_ADMIN, loggedIn.getRole());
    }

    @Test
    void login_shouldRejectMismatchedActorRole() {
        Account collector = new Account();
        collector.setUsername("collector01");
        collector.setPasswordHash(passwordEncoder.encode("secret1234"));
        collector.setRole(RoleConstants.COLLECTOR);
        collector.setStatus("ACTIVE");

        when(repository.findByUsername("collector01")).thenReturn(Optional.of(collector));

        LoginRequest req = new LoginRequest();
        req.setUsername("collector01");
        req.setPassword("secret1234");
        req.setRole(RoleConstants.ADMIN);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.login(req));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }
}
