package com.apartment.backend.account.security;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

public final class RoleConstants {

    public static final String ADMIN = "ADMIN";
    public static final String COLLECTOR = "COLLECTOR";
    public static final String VERIFIED_ADMIN = "VERIFIED_ADMIN";

    private RoleConstants() {
    }

    /**
     * Only explicitly verified database accounts receive administrator privileges.
     */
    public static String normalize(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return COLLECTOR;
        }
        String upper = rawRole.trim().toUpperCase(Locale.ROOT);
        return switch (upper) {
            case VERIFIED_ADMIN -> ADMIN;
            case COLLECTOR, "USER" -> COLLECTOR;
            default -> COLLECTOR;
        };
    }

    /**
     * Validates the role name used by the public API.
     */
    public static String storedRole(String role) {
        return ADMIN.equals(role) ? VERIFIED_ADMIN : COLLECTOR;
    }

    public static String parseSelectableRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vai trò không hợp lệ. Chỉ chấp nhận ADMIN hoặc COLLECTOR."
            );
        }
        String upper = rawRole.trim().toUpperCase(Locale.ROOT);
        if (ADMIN.equals(upper) || COLLECTOR.equals(upper)) {
            return upper;
        }
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Vai trò không hợp lệ. Chỉ chấp nhận ADMIN hoặc COLLECTOR."
        );
    }
}
