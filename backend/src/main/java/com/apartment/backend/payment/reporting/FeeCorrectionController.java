package com.apartment.backend.payment.reporting;

import com.apartment.backend.account.security.AuthInterceptor;
import com.apartment.backend.account.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class FeeCorrectionController {
    private final FeeCorrectionService service;
    public FeeCorrectionController(FeeCorrectionService service) { this.service = service; }
    // Separate contracts: deleting a debt is not a refund.
    public record CancelPaymentRequest(String reason, Boolean refundConfirmed) {}
    public record DeleteChargeRequest(String reason, Boolean deleteConfirmed) {}

    @PostMapping("/payments/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, @RequestBody CancelPaymentRequest body, HttpServletRequest request) {
        Long actor = admin(request);
        if (!Boolean.TRUE.equals(body.refundConfirmed()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cần xác nhận đã hoàn tiền trước khi hủy phiếu.");
        service.cancelPayment(id, body.reason(), true, actor);
    }

    @PostMapping("/apartment-fees/{id}/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @RequestBody DeleteChargeRequest body, HttpServletRequest request) {
        Long actor = admin(request);
        if (!Boolean.TRUE.equals(body.deleteConfirmed()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cần xác nhận xóa khoản thu.");
        service.deleteCharge(id, body.reason(), actor);
    }

    @GetMapping("/payment-workspace/corrections")
    public List<Map<String, Object>> history(@RequestParam(defaultValue = "0") int page,
            @RequestParam(required = false) String action, @RequestParam(required = false) Long originalId,
            @RequestParam(required = false) Long apartmentId, @RequestParam(required = false) String actor,
            @RequestParam(required = false) String search, @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to, HttpServletRequest request) {
        admin(request);
        return service.history(new FeeCorrectionService.HistoryFilter(page, action, originalId, apartmentId,
                actor, search, from, to));
    }
    private static Long admin(HttpServletRequest request) {
        if (!(request.getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR) instanceof AuthPrincipal principal))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        if (!principal.isAdmin()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Ban quản trị được hủy/xóa khoản thu.");
        return principal.userId();
    }
}
