
package com.apartment.backend.account.controller;

import com.apartment.backend.account.dto.LoginRequest;
import com.apartment.backend.account.dto.RegisterRequest;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.security.AuthInterceptor;
import com.apartment.backend.account.security.AuthPrincipal;
import com.apartment.backend.account.security.AuthTokenService;
import com.apartment.backend.account.security.RoleConstants;
import com.apartment.backend.account.service.AccountService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AccountController {

    private final AccountService service;
    private final AuthTokenService tokenService;

    public AccountController(AccountService service, AuthTokenService tokenService) {
        this.service = service;
        this.tokenService = tokenService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(
            @Valid @RequestBody RegisterRequest request) {

        Account account = service.register(request);

        return Map.of(
                "id", account.getId(),
                "username", account.getUsername(),
                "fullName", account.getFullName(),
                "email", account.getEmail(),
                "role", RoleConstants.normalize(account.getRole()),
                "message", "Đăng ký thành công"
        );
    }

    @PostMapping("/login")
    public Map<String, Object> login(
            @Valid @RequestBody LoginRequest request) {

        Account account = service.login(request);
        String role = RoleConstants.normalize(account.getRole());
        String token = tokenService.createToken(account);

        return Map.of(
                "id", account.getId(),
                "username", account.getUsername(),
                "fullName", account.getFullName(),
                "email", account.getEmail(),
                "role", role,
                "token", token,
                "message", "Thông tin đăng nhập hợp lệ"
        );
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest request) {
        AuthPrincipal principal = (AuthPrincipal) request.getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR);
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Chưa đăng nhập.");
        }
        Account account = service.getById(principal.userId());
        return Map.of(
                "id", account.getId(),
                "username", account.getUsername(),
                "fullName", account.getFullName(),
                "email", account.getEmail(),
                "role", RoleConstants.normalize(account.getRole())
        );
    }
}
