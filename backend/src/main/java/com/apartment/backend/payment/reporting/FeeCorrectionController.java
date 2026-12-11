package com.apartment.backend.payment.reporting;

import com.apartment.backend.account.security.AuthInterceptor;
import com.apartment.backend.account.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api")
public class FeeCorrectionController {
    private final FeeCorrectionService service;
    public FeeCorrectionController(FeeCorrectionService service) { this.service = service; }
    public record CorrectionRequest(String reason, boolean refundConfirmed) {}

    @PostMapping("/payments/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, @RequestBody CorrectionRequest body, HttpServletRequest request) {
        service.cancelPayment(id, body.reason(), body.refundConfirmed(), admin(request));
    }

    @PostMapping("/apartment-fees/{id}/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @RequestBody CorrectionRequest body, HttpServletRequest request) {
        service.deleteCharge(id, body.reason(), admin(request));
    }

    @GetMapping("/payment-workspace/corrections")
    public List<Map<String, Object>> history(@RequestParam(defaultValue = "0") int page, HttpServletRequest request) {
        admin(request);
        return service.history(page);
    }
    private static Long admin(HttpServletRequest request) {
        if (!(request.getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR) instanceof AuthPrincipal principal))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        if (!principal.isAdmin()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Ban quản trị được hủy/xóa khoản thu.");
        return principal.userId();
    }
}
