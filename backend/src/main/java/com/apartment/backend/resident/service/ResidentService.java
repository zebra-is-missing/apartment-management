package com.apartment.backend.resident.service;

import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.resident.dto.ResidentDtos.ApartmentLinkSummary;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentRequest;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentResponse;
import com.apartment.backend.resident.entity.ApartmentResident;
import com.apartment.backend.resident.entity.Resident;
import com.apartment.backend.resident.repository.ApartmentResidentRepository;
import com.apartment.backend.resident.repository.ResidentRepository;
import com.apartment.backend.resident.repository.ResidenceDeclarationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ResidentService {

    private final ResidentRepository residentRepository;
    private final ApartmentResidentRepository apartmentResidentRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidenceDeclarationRepository declarations;

    public ResidentService(
            ResidentRepository residentRepository,
            ApartmentResidentRepository apartmentResidentRepository,
            ApartmentRepository apartmentRepository,
            ResidenceDeclarationRepository declarations
    ) {
        this.residentRepository = Objects.requireNonNull(residentRepository);
        this.apartmentResidentRepository = Objects.requireNonNull(apartmentResidentRepository);
        this.apartmentRepository = Objects.requireNonNull(apartmentRepository);
        this.declarations = declarations;
    }

    public List<ResidentResponse> getAllResidents(Long apartmentId, String status) {
        var linksByResident = apartmentResidentRepository.findAll().stream()
                .collect(Collectors.groupingBy(ar -> ar.getResident().getId()));

        return residentRepository.findAll().stream()
                .map(resident -> toResponse(
                        resident,
                        linksByResident.getOrDefault(resident.getId(), List.of())
                ))
                .filter(res -> matchesApartment(res, apartmentId) && matchesStatus(res, status))
                .toList();
    }

    public Optional<ResidentResponse> getResidentById(Long id) {
        return residentRepository.findById(id)
                .map(resident -> toResponse(
                        resident,
                        apartmentResidentRepository.findByResident_Id(resident.getId())
                ));
    }

    @Transactional
    public ResidentResponse createResident(ResidentRequest request) {
        var resident = new Resident();
        applyResidentFields(resident, request);

        var idCard = resident.getIdCardNumber();
        if (idCard != null && residentRepository.existsByIdCardNumber(idCard)) {
            throw new IllegalArgumentException("Số định danh đã tồn tại: " + idCard);
        }

        var saved = residentRepository.save(resident);
        syncApartmentLink(saved, request, true);

        return toResponse(saved, apartmentResidentRepository.findByResident_Id(saved.getId()));
    }

    @Transactional
    public ResidentResponse updateResident(Long id, ResidentRequest request) {
        var resident = residentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cư dân với ID: " + id));

        applyResidentFields(resident, request);
        var updated = residentRepository.save(resident);
        syncApartmentLink(updated, request, false);

        return toResponse(updated, apartmentResidentRepository.findByResident_Id(updated.getId()));
    }

    @Transactional
    public void deleteResident(Long id) {
        if (!residentRepository.existsById(id)) {
            throw new IllegalArgumentException("Không tìm thấy cư dân để xóa với ID: " + id);
        }
        if (declarations.existsByResidentId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cư dân còn khai báo tạm trú hoặc tạm vắng.");
        }
        apartmentResidentRepository.deleteByResident_Id(id);
        residentRepository.deleteById(id);
    }

    private void applyResidentFields(Resident resident, ResidentRequest request) {
        var fullName = request.fullName() != null ? request.fullName().trim() : "";
        if (fullName.isBlank()) {
            throw new IllegalArgumentException("Họ và tên cư dân không được để trống.");
        }
        resident.setFullName(fullName);
        resident.setDateOfBirth(request.dateOfBirth());
        resident.setGender(normalizeBlankToNull(request.gender()));
        resident.setPhoneNumber(normalizeBlankToNull(request.phoneNumber()));
        resident.setIdCardNumber(normalizeBlankToNull(request.idCardNumber()));
    }

    private void syncApartmentLink(Resident resident, ResidentRequest request, boolean isCreate) {
        Long apartmentId = request.apartmentId();
        if (apartmentId == null) {
            return;
        }

        Apartment apartment = apartmentRepository.findById(apartmentId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với ID: " + apartmentId));

        var existingLinks = apartmentResidentRepository.findByResident_Id(resident.getId());
        ApartmentResident link = existingLinks.stream()
                .filter(ar -> Objects.equals(ar.getApartment().getId(), apartmentId))
                .findFirst()
                .orElseGet(() -> {
                    if (!isCreate && !existingLinks.isEmpty()) {
                        var first = existingLinks.get(0);
                        first.setApartment(apartment);
                        return first;
                    }
                    var created = new ApartmentResident();
                    created.setResident(resident);
                    created.setApartment(apartment);
                    return created;
                });

        link.setApartment(apartment);

        if (request.isHeadOfHousehold() != null) {
            link.setIsHeadOfHousehold(request.isHeadOfHousehold());
        }
        link.setRelationshipToHead(normalizeBlankToNull(request.relationshipToHead()));

        if (request.moveInDate() != null) {
            link.setMoveInDate(request.moveInDate());
        } else if (link.getMoveInDate() == null) {
            link.setMoveInDate(LocalDate.now());
        }

        link.setMoveOutDate(request.moveOutDate());
        apartmentResidentRepository.save(link);
    }

    private ResidentResponse toResponse(Resident resident, List<ApartmentResident> links) {
        var apartmentSummaries = links.stream()
                .map(ar -> new ApartmentLinkSummary(
                        ar.getId(),
                        ar.getApartment().getId(),
                        ar.getApartment().getApartmentNumber(),
                        ar.getApartment().getFloor(),
                        Boolean.TRUE.equals(ar.getIsHeadOfHousehold()),
                        ar.getRelationshipToHead(),
                        ar.getMoveInDate(),
                        ar.getMoveOutDate()
                ))
                .toList();

        ApartmentResident activeOrLatest = links.stream()
                .filter(ar -> ar.getMoveOutDate() == null)
                .findFirst()
                .orElse(links.isEmpty() ? null : links.get(links.size() - 1));

        String residencyStatus;
        if (activeOrLatest == null) {
            residencyStatus = "UNASSIGNED";
        } else if (activeOrLatest.getMoveOutDate() == null) {
            residencyStatus = "RESIDING";
        } else {
            residencyStatus = "MOVED_OUT";
        }

        return new ResidentResponse(
                resident.getId(),
                resident.getFullName(),
                resident.getDateOfBirth(),
                resident.getGender(),
                resident.getPhoneNumber(),
                resident.getIdCardNumber(),
                resident.getCreatedAt(),
                apartmentSummaries,
                activeOrLatest != null ? activeOrLatest.getApartment().getId() : null,
                activeOrLatest != null ? activeOrLatest.getApartment().getApartmentNumber() : null,
                activeOrLatest != null && Boolean.TRUE.equals(activeOrLatest.getIsHeadOfHousehold()),
                activeOrLatest != null ? activeOrLatest.getRelationshipToHead() : null,
                activeOrLatest != null ? activeOrLatest.getMoveInDate() : null,
                activeOrLatest != null ? activeOrLatest.getMoveOutDate() : null,
                residencyStatus
        );
    }

    private boolean matchesApartment(ResidentResponse response, Long apartmentId) {
        if (apartmentId == null) {
            return true;
        }
        return response.apartments().stream()
                .anyMatch(apt -> Objects.equals(apt.apartmentId(), apartmentId));
    }

    private boolean matchesStatus(ResidentResponse response, String status) {
        if (status == null || status.isBlank()) {
            return true;
        }
        return status.trim().equalsIgnoreCase(response.residencyStatus());
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        var trimmed = value.trim();
        return trimmed.isBlank() ? null : trimmed;
    }
}