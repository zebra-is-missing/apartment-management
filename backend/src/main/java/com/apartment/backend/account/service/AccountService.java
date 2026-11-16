
package com.apartment.backend.account.service;

import com.apartment.backend.account.dto.LoginRequest;
import com.apartment.backend.account.dto.RegisterRequest;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.repository.AccountRepository;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

@Service
public class AccountService {

    private final AccountRepository repository;
    private final PasswordEncoder passwordEncoder;

    public AccountService(
            AccountRepository repository,
            PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    // Đăng ký tài khoản
    public Account register(RegisterRequest request) {

        String username = request.getUsername()
                .trim().toLowerCase(Locale.ROOT);

        String email = request.getEmail()
                .trim().toLowerCase(Locale.ROOT);

        if (repository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Tên đăng nhập đã tồn tại"
            );
        }

        if (repository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email đã tồn tại"
            );
        }

        Account account = new Account();

        account.setUsername(username);
        account.setEmail(email);
        account.setPasswordHash(
                passwordEncoder.encode(request.getPassword())
        );
        account.setFullName(request.getFullName().trim());
        account.setPhone(request.getPhone());

        // Không nhận role/status từ người đăng ký
        account.setRole("USER");
        account.setStatus("ACTIVE");

        try {
            return repository.saveAndFlush(account);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username hoặc email đã được sử dụng",
                    ex
            );
        }
    }

    // Kiểm tra thông tin đăng nhập
    public Account login(LoginRequest request) {

        String username = request.getUsername()
                .trim().toLowerCase(Locale.ROOT);

        Account account = repository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Tên đăng nhập hoặc mật khẩu không đúng"
                ));

        if (!passwordEncoder.matches(
                request.getPassword(),
                account.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Tên đăng nhập hoặc mật khẩu không đúng"
            );
        }

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tài khoản không hoạt động"
            );
        }

        return account;
    }
}
