package com.apartment.backend.account.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class CurrentActor {
    private CurrentActor() {}
    public static Long id(HttpServletRequest request) {
        if (!(request.getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR) instanceof AuthPrincipal principal)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        return principal.userId();
    }
}
