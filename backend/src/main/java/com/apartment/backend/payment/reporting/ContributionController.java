package com.apartment.backend.payment.reporting;

import jakarta.validation.Valid;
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
    public Map<String, Object> record(@Valid @RequestBody ContributionRequest request) { return service.record(request); }
}
