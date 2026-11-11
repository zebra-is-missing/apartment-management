
package com.apartment.backend.apartment.controller;

import com.apartment.backend.apartment.dto.ApartmentRequest;
import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.service.ApartmentService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/apartments")
public class ApartmentController {

    private final ApartmentService service;

    public ApartmentController(ApartmentService service) {
        this.service = service;
    }

    @GetMapping
    public List<Apartment> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Apartment getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Apartment create(
            @Valid @RequestBody ApartmentRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public Apartment update(
            @PathVariable Long id,
            @Valid @RequestBody ApartmentRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
