package com.apartment.backend.fee.controller;

import com.apartment.backend.fee.dto.*;
import com.apartment.backend.fee.service.FeeCollectionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/fee-collections")
public class FeeCollectionController {
    private final FeeCollectionService service;
    public FeeCollectionController(FeeCollectionService service) { this.service = service; }

    @GetMapping("/apartments")
    public List<CollectionApartmentResponse> apartments() { return service.apartments(); }

    @GetMapping
    public List<FeeCollectionResponse> list() { return service.list(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FeeCollectionResponse create(@Valid @RequestBody FeeCollectionRequest request) {
        return service.create(request);
    }

    @PostMapping("/{id}/collect")
    public FeeCollectionResponse collect(@PathVariable("id") long id) { return service.collect(id); }
}
