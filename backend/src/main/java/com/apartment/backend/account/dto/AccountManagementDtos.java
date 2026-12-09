package com.apartment.backend.account.dto;

import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.security.RoleConstants;
import jakarta.validation.constraints.*;

public final class AccountManagementDtos {
    private AccountManagementDtos() {}

    public record ProfileRequest(
            @NotBlank @Size(min = 3, max = 50) String username,
            @NotBlank @Email @Size(max = 100) String email,
            @NotBlank @Size(max = 100) String fullName,
            @Size(max = 20) String phone
    ) {}

    public record PasswordRequest(
            @NotBlank @Size(max = 72) String currentPassword,
            @NotBlank @Size(min = 8, max = 72) String newPassword
    ) {}

    public record RoleRequest(@NotBlank String role) {}
    public record StatusRequest(@NotBlank String status) {}

    public record AdminSetupRequest(@NotBlank @Size(max = 256) String code) {}

    public record Profile(Long id, String username, String email, String fullName,
                          String phone, String role, String status) {
        public static Profile from(Account account) {
            return new Profile(account.getId(), account.getUsername(), account.getEmail(),
                    account.getFullName(), account.getPhone(), RoleConstants.normalize(account.getRole()),
                    account.getStatus());
        }
    }

    public record Session(Profile account, String token) {}
}
