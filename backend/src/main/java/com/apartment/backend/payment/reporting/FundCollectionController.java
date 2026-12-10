package com.apartment.backend.payment.reporting;

import com.apartment.backend.account.security.AuthPrincipal;
import com.apartment.backend.account.security.AuthInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/payment-workspace/funds")
public class FundCollectionController {
    private final FundCollectionService service;
    public FundCollectionController(FundCollectionService service) { this.service = service; }

    @GetMapping("/{feeId}/households")
    public FundCollectionService.Ledger households(@PathVariable Long feeId) {
        return service.households(feeId);
    }

    @PostMapping("/collect")
    @ResponseStatus(HttpStatus.CREATED)
    public FundCollectionService.Result collect(@Valid @RequestBody FundCollectionRequest request,
                                                HttpServletRequest http) {
        if (!(http.getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR) instanceof AuthPrincipal principal)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        return service.collect(request, principal.userId());
    }
}
