package com.apartment.backend.account.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;

public class AuthInterceptor implements HandlerInterceptor {

    public static final String AUTH_PRINCIPAL_ATTR = "authPrincipal";
    private final AuthTokenService tokenService;

    public AuthInterceptor(AuthTokenService tokenService) {
        this.tokenService = tokenService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }

        String path = request.getRequestURI();
        if (!path.startsWith("/api/") || isPublicAuthEndpoint(path)) {
            return true;
        }

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để tiếp tục."
            );
        }

        String token = header.substring(7).trim();
        AuthPrincipal principal = tokenService.parseToken(token)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Phiên đăng nhập không hợp lệ hoặc đã hết hạn."
                ));

        request.setAttribute(AUTH_PRINCIPAL_ATTR, principal);

        if (!principal.isAdmin() && !isAllowedForCollector(request.getMethod(), path)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tài khoản Người thu tiền chỉ có quyền xem dữ liệu và thu tiền, không thể sửa đổi dữ liệu."
            );
        }

        return true;
    }

    private boolean isPublicAuthEndpoint(String path) {
        return "/api/auth/login".equals(path) || "/api/auth/register".equals(path);
    }

    private boolean isAllowedForCollector(String method, String path) {
        if ("/api/auth/accounts".equals(path) || path.startsWith("/api/auth/accounts/")) {
            return false;
        }
        if (HttpMethod.PUT.matches(method)) {
            return "/api/auth/me".equals(path) || "/api/auth/me/password".equals(path)
                    || "/api/auth/me/admin-setup".equals(path);
        }
        if (HttpMethod.GET.matches(method) || HttpMethod.HEAD.matches(method)) {
            return !path.startsWith("/api/residents/")
                    || (!path.contains("/declarations") && !path.contains("/residence-events"));
        }
        if (HttpMethod.POST.matches(method)) {
            return "/api/payments".equals(path)
                    || "/api/payment-workspace/contributions".equals(path)
                    || "/api/payment-workspace/funds/collect".equals(path);
        }
        return false;
    }
}
