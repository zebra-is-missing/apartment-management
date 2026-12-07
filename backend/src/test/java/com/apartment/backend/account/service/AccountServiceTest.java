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

    private AccountRepository repository;
    private PasswordEncoder passwordEncoder;
    private AccountService service;

    @BeforeEach
    void setUp() {
        repository = mock(AccountRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        service = new AccountService(repository, passwordEncoder);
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
        assertEquals("ACTIVE", saved.getStatus());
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
    void login_shouldSucceedWhenActorRoleMatches() {
        Account admin = new Account();
        admin.setUsername("admin01");
        admin.setPasswordHash(passwordEncoder.encode("secret1234"));
        admin.setRole(RoleConstants.ADMIN);
        admin.setStatus("ACTIVE");

        when(repository.findByUsername("admin01")).thenReturn(Optional.of(admin));

        LoginRequest req = new LoginRequest();
        req.setUsername("admin01");
        req.setPassword("secret1234");
        req.setRole(RoleConstants.ADMIN);

        Account loggedIn = service.login(req);
        assertEquals(RoleConstants.ADMIN, loggedIn.getRole());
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
