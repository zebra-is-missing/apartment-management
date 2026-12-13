package com.apartment.backend.resident.service;

import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.resident.dto.ResidentDtos.ApartmentLinkSummary;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEvent;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEventRequest;
import com.apartment.backend.resident.dto.ResidentDtos.ResidenceEventType;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentRequest;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentResponse;
import com.apartment.backend.resident.entity.ApartmentResident;
import com.apartment.backend.resident.entity.Resident;
import com.apartment.backend.resident.repository.ApartmentResidentRepository;
import com.apartment.backend.resident.repository.ResidentRepository;
import com.apartment.backend.resident.repository.ResidenceDeclarationRepository;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ResidentService {

    private static final ZoneId RESIDENCE_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Comparator<ApartmentResident> STAY_ORDER = Comparator
            .comparing(ApartmentResident::getMoveInDate)
            .thenComparing(ApartmentResident::getId);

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
        syncApartmentLink(saved, request);

        return toResponse(saved, apartmentResidentRepository.findByResident_Id(saved.getId()));
    }

    @Transactional
    public ResidentResponse updateResident(Long id, ResidentRequest request) {
        var resident = residentRepository.findForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cư dân với ID: " + id));

        applyResidentFields(resident, request);
        Resident updated;
        try {
            updated = residentRepository.save(resident);
            residentRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            if (ex.getCause() instanceof ConstraintViolationException violation) {
                String constraint = violation.getConstraintName();
                if ("uq_residents_national_id".equals(constraint)
                        || "residents.uq_residents_national_id".equals(constraint)) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Số CCCD đã được sử dụng cho cư dân khác.", ex);
                }
            }
            throw ex;
        }
        syncApartmentLink(updated, request);

        return toResponse(updated, apartmentResidentRepository.findByResident_Id(updated.getId()));
    }

    @Transactional
    public void deleteResident(Long id) {
        if (residentRepository.findForUpdate(id).isEmpty()) {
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
        if (request.dateOfBirth() != null && resident.getDateOfDeath() != null
                && request.dateOfBirth().isAfter(resident.getDateOfDeath())) {
            throw new IllegalArgumentException("Ngày sinh phải trước hoặc bằng ngày mất.");
        }
        resident.setFullName(fullName);
        resident.setDateOfBirth(request.dateOfBirth());
        resident.setGender(normalizeBlankToNull(request.gender()));
        resident.setPhoneNumber(normalizeBlankToNull(request.phoneNumber()));
        resident.setIdCardNumber(normalizeBlankToNull(request.idCardNumber()));
    }

    private void syncApartmentLink(Resident resident, ResidentRequest request) {
        Long apartmentId = request.apartmentId();
        if (apartmentId == null) {
            return;
        }

        var links = apartmentResidentRepository.findByResident_Id(resident.getId());
        var latest = links.stream().max(STAY_ORDER).orElse(null);
        LocalDate today = LocalDate.now(RESIDENCE_ZONE);
        if (latest != null && latest.getApartment().getId().equals(apartmentId)) {
            LocalDate start = request.moveInDate() != null ? request.moveInDate() : latest.getMoveInDate();
            if (latest.getMoveOutDate() == null || latest.getMoveOutDate().isAfter(today)) {
                requireLivingResident(resident);
                validateStayDates(resident, start, request.moveOutDate());
                if ((latest.isHouseholdSplit() && !start.equals(latest.getMoveInDate()))
                        || links.stream().anyMatch(link -> link != latest
                                && (link.getMoveOutDate() == null || link.getMoveOutDate().isAfter(start)))) {
                    throw new IllegalArgumentException("Ngày vào ở xung đột với lịch sử cư trú.");
                }
                latest.setMoveInDate(start);
                latest.setMoveOutDate(request.moveOutDate());
                updateHouseholdRole(latest, request.isHeadOfHousehold(), request.relationshipToHead());
                return;
            }
            if (start.equals(latest.getMoveInDate())) {
                if (!Objects.equals(request.moveOutDate(), latest.getMoveOutDate())) {
                    throw new IllegalArgumentException("Đợt cư trú đã kết thúc. Ghi nhận chuyển đến để tạo đợt mới.");
                }
                return;
            }
        }
        LocalDate start = request.moveInDate() != null ? request.moveInDate() : today;
        openStay(resident, latest, apartmentId, start, request.moveOutDate(),
                request.isHeadOfHousehold(), request.relationshipToHead(), false);
    }

    @Transactional(readOnly = true)
    public List<ResidenceEvent> getResidenceEvents(Long id) {
        var resident = residentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cư dân."));
        return residenceEvents(resident);
    }

    @Transactional
    public List<ResidenceEvent> recordResidenceEvent(Long id, ResidenceEventRequest request) {
        var resident = residentRepository.findForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cư dân."));
        var date = request.date();
        if (request.type() == null || date == null) {
            throw new IllegalArgumentException("Chọn loại biến động và ngày có hiệu lực.");
        }
        var links = apartmentResidentRepository.findByResident_Id(id);
        var latest = links.stream().max(STAY_ORDER).orElse(null);
        switch (request.type()) {
            case BIRTH -> {
                if (date.isAfter(LocalDate.now(RESIDENCE_ZONE))
                        || (resident.getDateOfBirth() != null && !resident.getDateOfBirth().equals(date))
                        || (resident.getDateOfDeath() != null && date.isAfter(resident.getDateOfDeath()))
                        || links.stream().anyMatch(link -> date.isAfter(link.getMoveInDate()))) {
                    throw new IllegalArgumentException("Ngày sinh phải khớp hồ sơ và không được sau ngày hiện tại, ngày mất hoặc ngày vào ở.");
                }
                resident.setDateOfBirth(date);
            }
            case DEATH -> {
                if (date.equals(resident.getDateOfDeath())) {
                    break;
                }
                requireLivingResident(resident);
                if (date.isAfter(LocalDate.now(RESIDENCE_ZONE))
                        || (resident.getDateOfBirth() != null && date.isBefore(resident.getDateOfBirth()))
                        || (latest != null && date.isBefore(latest.getMoveInDate()))) {
                    throw new IllegalArgumentException("Ngày mất phải từ ngày sinh và ngày vào ở gần nhất đến ngày hiện tại.");
                }
                resident.setDateOfDeath(date);
                links.stream().filter(link -> isStayingOn(link, date)).forEach(link -> link.setMoveOutDate(date));
            }
            case MOVE_OUT -> {
                requireLivingResident(resident);
                if (latest == null || date.isBefore(latest.getMoveInDate())
                        || (latest.getMoveOutDate() != null && !date.equals(latest.getMoveOutDate()))) {
                    throw new IllegalArgumentException("Cần có đợt cư trú chưa kết thúc tại ngày chuyển đi.");
                }
                latest.setMoveOutDate(date);
            }
            case MOVE_IN, HOUSEHOLD_SPLIT -> {
                boolean split = request.type() == ResidenceEventType.HOUSEHOLD_SPLIT;
                if (latest != null && date.equals(latest.getMoveInDate())
                        && latest.getApartment().getId().equals(request.apartmentId())
                        && latest.isHouseholdSplit() == split) {
                    break;
                }
                if (split && (latest == null || !isStayingOn(latest, date)
                        || latest.getApartment().getId().equals(request.apartmentId()))) {
                    throw new IllegalArgumentException("Tách hộ cần đợt cư trú đang có hiệu lực và căn hộ mới khác căn hộ cũ.");
                }
                openStay(resident, latest, request.apartmentId(), date, null,
                        split || Boolean.TRUE.equals(request.isHeadOfHousehold()),
                        split ? null : request.relationshipToHead(), split);
            }
        }
        return residenceEvents(resident);
    }

    private void openStay(Resident resident, ApartmentResident latest, Long apartmentId, LocalDate start,
                          LocalDate end, Boolean head, String relationship, boolean split) {
        requireLivingResident(resident);
        validateStayDates(resident, start, end);
        if (apartmentId == null) {
            throw new IllegalArgumentException("Chọn căn hộ đến.");
        }
        Apartment apartment = apartmentRepository.findById(apartmentId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với ID: " + apartmentId));
        if (latest != null) {
            LocalDate previousEnd = latest.getMoveOutDate();
            LocalDate today = LocalDate.now(RESIDENCE_ZONE);
            if (start.isBefore(latest.getMoveInDate())
                    || (previousEnd != null && !previousEnd.isAfter(today) && start.isBefore(previousEnd))) {
                throw new IllegalArgumentException("Ngày vào ở xung đột với đợt cư trú trước.");
            }
            if (previousEnd == null || start.isBefore(previousEnd)) {
                if (latest.getApartment().getId().equals(apartmentId)) {
                    throw new IllegalArgumentException("Cư dân đã có đợt cư trú chưa kết thúc tại căn hộ này.");
                }
                latest.setMoveOutDate(start);
            }
        }
        var link = new ApartmentResident();
        link.setResident(resident);
        link.setApartment(apartment);
        link.setMoveInDate(start);
        link.setMoveOutDate(end);
        link.setHouseholdSplit(split);
        updateHouseholdRole(link, head, relationship);
        apartmentResidentRepository.save(link);
    }

    private void updateHouseholdRole(ApartmentResident link, Boolean head, String relationship) {
        String normalizedRelationship = normalizeBlankToNull(relationship);
        if (normalizedRelationship != null && normalizedRelationship.length() > 50) {
            throw new IllegalArgumentException("Quan hệ với chủ hộ tối đa 50 ký tự.");
        }
        if (head != null) {
            link.setIsHeadOfHousehold(head);
        }
        link.setRelationshipToHead(normalizedRelationship);
    }

    private void requireLivingResident(Resident resident) {
        if (resident.getDateOfDeath() != null) {
            throw new IllegalArgumentException("Cư dân đã được ghi nhận mất.");
        }
    }

    private void validateStayDates(Resident resident, LocalDate start, LocalDate end) {
        if (end != null && end.isBefore(start)) {
            throw new IllegalArgumentException("Ngày chuyển đi phải từ ngày vào ở trở đi.");
        }
        if (resident.getDateOfBirth() != null && start.isBefore(resident.getDateOfBirth())) {
            throw new IllegalArgumentException("Ngày vào ở phải từ ngày sinh trở đi.");
        }
    }

    private boolean isStayingOn(ApartmentResident link, LocalDate date) {
        return !date.isBefore(link.getMoveInDate())
                && (link.getMoveOutDate() == null || date.isBefore(link.getMoveOutDate()));
    }

    private List<ResidenceEvent> residenceEvents(Resident resident) {
        var events = new ArrayList<ResidenceEvent>();
        if (resident.getDateOfBirth() != null) {
            events.add(new ResidenceEvent(ResidenceEventType.BIRTH, resident.getDateOfBirth(), null, null, null));
        }
        if (resident.getDateOfDeath() != null) {
            events.add(new ResidenceEvent(ResidenceEventType.DEATH, resident.getDateOfDeath(), null, null, null));
        }
        apartmentResidentRepository.findByResident_Id(resident.getId()).stream().sorted(STAY_ORDER.reversed())
                .forEach(link -> {
                    var apartment = link.getApartment();
                    var type = link.isHouseholdSplit() ? ResidenceEventType.HOUSEHOLD_SPLIT : ResidenceEventType.MOVE_IN;
                    events.add(new ResidenceEvent(type, link.getMoveInDate(), link.getId(), apartment.getId(), apartment.getApartmentNumber()));
                    if (link.getMoveOutDate() != null && !link.getMoveOutDate().equals(resident.getDateOfDeath())) {
                        events.add(new ResidenceEvent(ResidenceEventType.MOVE_OUT, link.getMoveOutDate(), link.getId(), apartment.getId(), apartment.getApartmentNumber()));
                    }
                });
        return events.stream().sorted(Comparator.comparing(ResidenceEvent::date).reversed()).toList();
    }

    private ResidentResponse toResponse(Resident resident, List<ApartmentResident> links) {
        var apartmentSummaries = links.stream()
                .sorted(STAY_ORDER.reversed())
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

        LocalDate today = LocalDate.now(RESIDENCE_ZONE);
        var current = links.stream().filter(link -> isStayingOn(link, today)).max(STAY_ORDER).orElse(null);
        var upcoming = links.stream().filter(link -> link.getMoveInDate().isAfter(today)).min(STAY_ORDER).orElse(null);
        var activeOrLatest = current != null ? current : upcoming;
        if (activeOrLatest == null) {
            activeOrLatest = links.stream().max(STAY_ORDER).orElse(null);
        }

        String residencyStatus;
        if (resident.getDateOfDeath() != null) {
            residencyStatus = "DECEASED";
        } else if (current != null) {
            residencyStatus = "RESIDING";
        } else if (upcoming != null) {
            residencyStatus = "SCHEDULED";
        } else if (activeOrLatest == null) {
            residencyStatus = "UNASSIGNED";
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
