package com.apartment.backend.payment.reporting;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import com.apartment.backend.account.security.CurrentActor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/payment-workspace/contributions")
public class ContributionController {
    private final ContributionService service;
    public ContributionController(ContributionService service) { this.service = service; }
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> record(@Valid @RequestBody ContributionRequest request, HttpServletRequest http) {
        return service.record(request, CurrentActor.id(http));
    }
}
