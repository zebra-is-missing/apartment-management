package com.apartment.backend.account.security;

public record AuthPrincipal(Long userId, String username, String role) {

    public boolean isAdmin() {
        return RoleConstants.ADMIN.equals(role);
    }
}
