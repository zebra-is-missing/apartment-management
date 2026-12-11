package com.apartment.backend.payment.reporting;

import com.apartment.backend.account.security.CurrentActor;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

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
        return service.collect(request, CurrentActor.id(http));
    }
}
