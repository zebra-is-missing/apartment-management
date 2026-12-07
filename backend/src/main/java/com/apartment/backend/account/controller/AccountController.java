
package com.apartment.backend.account.controller;

import com.apartment.backend.account.dto.AccountManagementDtos.*;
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

import java.util.List;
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
                "status", account.getStatus(),
                "message", "PENDING".equals(account.getStatus()) ? "Đã gửi yêu cầu đăng ký." : "Đã thiết lập Ban quản trị."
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
    public Profile me(HttpServletRequest request) {
        return Profile.from(service.getById(principal(request).userId()));
    }

    @PutMapping("/me")
    public Session updateMe(HttpServletRequest request, @Valid @RequestBody ProfileRequest profile) {
        return session(service.updateProfile(principal(request).userId(), profile));
    }

    @PutMapping("/me/password")
    public Session changePassword(HttpServletRequest request, @Valid @RequestBody PasswordRequest password) {
        return session(service.changePassword(principal(request).userId(), password));
    }

    @GetMapping("/me/admin-setup")
    public boolean adminSetupAvailable(HttpServletRequest request) {
        principal(request);
        return service.isAdminSetupAvailable();
    }

    @PutMapping("/me/admin-setup")
    public Session setupFirstAdmin(HttpServletRequest request, @Valid @RequestBody AdminSetupRequest setup) {
        return session(service.setupFirstAdmin(principal(request).userId(), setup.code()));
    }

    @GetMapping("/accounts")
    public List<Profile> listAccounts(HttpServletRequest request) {
        admin(request);
        return service.listAccounts().stream().map(Profile::from).toList();
    }

    @PostMapping("/accounts")
    @ResponseStatus(HttpStatus.CREATED)
    public Profile createAccount(HttpServletRequest request, @Valid @RequestBody RegisterRequest account) {
        return Profile.from(service.createManaged(admin(request).userId(), account));
    }

    @PutMapping("/accounts/{id}/role")
    public Profile updateRole(HttpServletRequest request, @PathVariable Long id,
                              @Valid @RequestBody RoleRequest role) {
        return Profile.from(service.updateRole(admin(request).userId(), id, role.role()));
    }

    @PutMapping("/accounts/{id}/status")
    public Profile updateStatus(HttpServletRequest request, @PathVariable Long id,
                                @Valid @RequestBody StatusRequest status) {
        return Profile.from(service.updateStatus(admin(request).userId(), id, status.status()));
    }

    private Session session(Account account) {
        return new Session(Profile.from(account), tokenService.createToken(account));
    }

    private AuthPrincipal admin(HttpServletRequest request) {
        AuthPrincipal principal = principal(request);
        if (!principal.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Ban quản trị được quản lý tài khoản.");
        }
        return principal;
    }

    private AuthPrincipal principal(HttpServletRequest request) {
        AuthPrincipal principal = (AuthPrincipal) request.getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR);
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Chưa đăng nhập.");
        }
        return principal;
    }
}
