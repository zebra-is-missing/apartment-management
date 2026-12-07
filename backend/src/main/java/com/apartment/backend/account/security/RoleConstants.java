package com.apartment.backend.account.security;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

public final class RoleConstants {

    public static final String ADMIN = "ADMIN";
    public static final String COLLECTOR = "COLLECTOR";

    private RoleConstants() {
    }

    /**
     * Normalizes stored DB roles so legacy MANAGER/USER rows map cleanly to the two actors.
     */
    public static String normalize(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return COLLECTOR;
        }
        String upper = rawRole.trim().toUpperCase(Locale.ROOT);
        return switch (upper) {
            case ADMIN, "MANAGER" -> ADMIN;
            case COLLECTOR, "USER" -> COLLECTOR;
            default -> COLLECTOR;
        };
    }

    /**
     * Validates role selected by user during registration or actor-tab login.
     */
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
