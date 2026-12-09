package com.apartment.backend.resident.controller;

import com.apartment.backend.resident.entity.ResidenceDeclaration;
import com.apartment.backend.resident.entity.ResidenceDeclaration.Type;
import com.apartment.backend.resident.repository.ResidenceDeclarationRepository;
import com.apartment.backend.resident.repository.ResidentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/residents/{residentId}/declarations")
public class ResidenceDeclarationController {
    private final ResidentRepository residents;
    private final ResidenceDeclarationRepository declarations;

    public ResidenceDeclarationController(ResidentRepository residents, ResidenceDeclarationRepository declarations) {
        this.residents = residents;
        this.declarations = declarations;
    }

    @GetMapping
    public List<ResidenceDeclaration> list(@PathVariable Long residentId) {
        requireResident(residentId);
        return declarations.findByResidentIdOrderByStartDateDescIdDesc(residentId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResidenceDeclaration create(@PathVariable Long residentId, @Valid @RequestBody DeclarationRequest request) {
        requireResident(residentId);
        return save(new ResidenceDeclaration(residentId), request);
    }

    @PutMapping("/{id}")
    public ResidenceDeclaration update(@PathVariable Long residentId, @PathVariable Long id,
                                       @Valid @RequestBody DeclarationRequest request) {
        return save(find(residentId, id), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long residentId, @PathVariable Long id) {
        declarations.delete(find(residentId, id));
    }

    private ResidenceDeclaration save(ResidenceDeclaration declaration, DeclarationRequest request) {
        if (request.endDate() != null && request.endDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày kết thúc phải từ ngày bắt đầu trở đi.");
        }
        String destination = trim(request.destinationAddress());
        String permanent = trim(request.permanentAddress());
        if (request.type() == Type.TEMPORARY_ABSENCE && destination == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập địa chỉ nơi đến khi tạm vắng.");
        }
        if (request.type() == Type.TEMPORARY_RESIDENCE && permanent == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập địa chỉ thường trú khi tạm trú.");
        }
        declaration.update(request.type(), request.startDate(), request.endDate(), trim(request.reason()),
                request.type() == Type.TEMPORARY_ABSENCE ? destination : null,
                request.type() == Type.TEMPORARY_RESIDENCE ? permanent : null);
        return declarations.save(declaration);
    }

    private void requireResident(Long id) {
        if (!residents.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cư dân.");
        }
    }

    private ResidenceDeclaration find(Long residentId, Long id) {
        return declarations.findByIdAndResidentId(id, residentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khai báo của cư dân."));
    }

    private String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record DeclarationRequest(
            @NotNull Type type,
            @NotNull LocalDate startDate,
            LocalDate endDate,
            @Size(max = 1000) String reason,
            @Size(max = 500) String destinationAddress,
            @Size(max = 500) String permanentAddress
    ) {}
}
