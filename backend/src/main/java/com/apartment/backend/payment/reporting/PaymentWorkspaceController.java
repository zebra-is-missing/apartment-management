package com.apartment.backend.payment.reporting;

import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/payment-workspace")
public class PaymentWorkspaceController {
    private final PaymentWorkspaceService service;
    public PaymentWorkspaceController(PaymentWorkspaceService service) { this.service = service; }

    @GetMapping("/options")
    public Map<String, Object> options(@RequestParam(defaultValue = "false") boolean excludeFunds) {
        return service.options(excludeFunds);
    }

    @GetMapping("/obligations")
    public List<Map<String, Object>> obligations(@RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) String group, @RequestParam(required = false) Long feeId,
            @RequestParam(required = false) String period) {
        return service.obligations(apartmentId, group, feeId, period);
    }

    @GetMapping("/history")
    public Map<String, Object> history(@RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) Long receivedBy, @RequestParam(required = false) String group,
            @RequestParam(required = false) Long feeId, @RequestParam(required = false) String period,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.history(apartmentId, receivedBy, group, feeId, period, page, size);
    }

    @GetMapping("/history-lines")
    public List<Map<String, Object>> historyLines(@RequestParam(required = false) Long apartmentId,
            @RequestParam(required = false) Long receivedBy, @RequestParam(required = false) String group,
            @RequestParam(required = false) Long feeId, @RequestParam(required = false) String period) {
        return service.historyLines(apartmentId, receivedBy, group, feeId, period);
    }

    @GetMapping("/reconcile")
    public Map<String, Object> reconcile(@RequestParam List<Long> ids) { return service.reconcile(ids); }

    @GetMapping("/receipts/{id}")
    public Map<String, Object> receipt(@PathVariable Long id) { return service.receipt(id); }

    @GetMapping("/statistics")
    public Map<String, Object> statistics(@RequestParam(defaultValue = "MONTH") String granularity,
            @RequestParam int year, @RequestParam(defaultValue = "1") int month,
            @RequestParam(defaultValue = "1") int quarter, @RequestParam(defaultValue = "DUE") String basis) {
        return service.statistics(ReportingPeriod.of(granularity, year, month, quarter), basis);
    }
}
