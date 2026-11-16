
package com.apartment.backend.account.controller;

import com.apartment.backend.account.dto.LoginRequest;
import com.apartment.backend.account.dto.RegisterRequest;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.service.AccountService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AccountController {

    private final AccountService service;

    public AccountController(AccountService service) {
        this.service = service;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(
            @Valid @RequestBody RegisterRequest request) {

        Account account = service.register(request);

        return Map.of(
                "id", account.getId(),
                "username", account.getUsername(),
                "email", account.getEmail(),
                "message", "Đăng ký thành công"
        );
    }

    @PostMapping("/login")
    public Map<String, Object> login(
            @Valid @RequestBody LoginRequest request) {

        Account account = service.login(request);

        return Map.of(
                "id", account.getId(),
                "username", account.getUsername(),
                "role", account.getRole(),
                "message", "Thông tin đăng nhập hợp lệ"
        );
    }
}
