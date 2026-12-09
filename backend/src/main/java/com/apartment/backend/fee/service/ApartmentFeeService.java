package com.apartment.backend.fee.service;

import com.apartment.backend.fee.dto.ApartmentFeeRequest;
import com.apartment.backend.fee.dto.ApartmentFeeResponse;
import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.fee.entity.Fee;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;
import com.apartment.backend.fee.repository.FeeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
@Transactional
public class ApartmentFeeService {

    private final ApartmentFeeRepository apartmentFeeRepository;
    private final FeeRepository feeRepository;

    private static final Set<String> VALID_STATUSES =
            Set.of("UNPAID", "PARTIAL", "PAID");

    public ApartmentFeeService(
            ApartmentFeeRepository apartmentFeeRepository,
            FeeRepository feeRepository
    ) {
        this.apartmentFeeRepository = apartmentFeeRepository;
        this.feeRepository = feeRepository;
    }

    // Get all apartment fees
    @Transactional(readOnly = true)
    public List<ApartmentFeeResponse> getAllApartmentFees() {
        return apartmentFeeRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get apartment fee by ID
    @Transactional(readOnly = true)
    public ApartmentFeeResponse getApartmentFeeById(Long id) {
        return convertToResponse(findApartmentFeeById(id));
    }

    // Get fees belonging to an apartment
    @Transactional(readOnly = true)
    public List<ApartmentFeeResponse> getFeesByApartmentId(Long apartmentId) {
        return apartmentFeeRepository.findByApartmentId(apartmentId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get fees by payment status
    @Transactional(readOnly = true)
    public List<ApartmentFeeResponse> getFeesByPaymentStatus(
            String paymentStatus
    ) {
        String status = normalizeStatus(paymentStatus);

        return apartmentFeeRepository.findByPaymentStatus(status)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Create a new apartment fee
    public ApartmentFeeResponse createApartmentFee(
            ApartmentFeeRequest request
    ) {
        Fee fee = findFeeById(request.getFeeId());
        if (fee.getCollectionCode() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Use the fee collection API");
        }

        if (Boolean.FALSE.equals(fee.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot create an apartment fee for an inactive fee"
            );
        }

        checkDuplicate(
                request.getApartmentId(),
                request.getFeeId(),
                request.getFeePeriod(),
                null
        );

        ApartmentFee apartmentFee = new ApartmentFee();

        apartmentFee.setApartmentId(request.getApartmentId());
        apartmentFee.setFeeId(request.getFeeId());
        apartmentFee.setFeePeriod(request.getFeePeriod().trim());
        apartmentFee.setAmountDue(request.getAmountDue());
        apartmentFee.setDueDate(request.getDueDate());

        String status = request.getPaymentStatus() == null
                ? "UNPAID"
                : normalizeStatus(request.getPaymentStatus());

        apartmentFee.setPaymentStatus(status);

        ApartmentFee saved =
                apartmentFeeRepository.save(apartmentFee);

        return convertToResponse(saved);
    }

    // Update an existing apartment fee
    public ApartmentFeeResponse updateApartmentFee(
            Long id,
            ApartmentFeeRequest request
    ) {
        ApartmentFee apartmentFee = findApartmentFeeById(id);
        rejectManagedCollection(apartmentFee);

        // Ensure the referenced fee exists
        if (findFeeById(request.getFeeId()).getCollectionCode() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Use the fee collection API");
        }

        checkDuplicate(
                request.getApartmentId(),
                request.getFeeId(),
                request.getFeePeriod(),
                id
        );

        apartmentFee.setApartmentId(request.getApartmentId());
        apartmentFee.setFeeId(request.getFeeId());
        apartmentFee.setFeePeriod(request.getFeePeriod().trim());
        apartmentFee.setAmountDue(request.getAmountDue());
        apartmentFee.setDueDate(request.getDueDate());

        if (request.getPaymentStatus() != null) {
            apartmentFee.setPaymentStatus(
                    normalizeStatus(request.getPaymentStatus())
            );
        }

        ApartmentFee updated =
                apartmentFeeRepository.save(apartmentFee);

        return convertToResponse(updated);
    }

    // Delete an apartment fee
    public void deleteApartmentFee(Long id) {
        ApartmentFee apartmentFee = findApartmentFeeById(id);
        rejectManagedCollection(apartmentFee);
        apartmentFeeRepository.delete(apartmentFee);
    }

    private void rejectManagedCollection(ApartmentFee item) {
        if (item.getCollectionType() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Use the fee collection API for this record");
        }
    }

    // Find apartment fee by ID
    private ApartmentFee findApartmentFeeById(Long id) {
        return apartmentFeeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Apartment fee not found with ID: " + id
                ));
    }

    // Find fee by ID
    private Fee findFeeById(Long id) {
        return feeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Fee not found with ID: " + id
                ));
    }

    // Validate payment status
    private String normalizeStatus(String status) {
        String normalized = status.trim().toUpperCase();

        if (!VALID_STATUSES.contains(normalized)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid payment status. Allowed values: "
                            + VALID_STATUSES
            );
        }

        return normalized;
    }

    // Prevent duplicate fee for the same apartment and period
    private void checkDuplicate(
            Long apartmentId,
            Long feeId,
            String feePeriod,
            Long excludedId
    ) {
        boolean duplicate = apartmentFeeRepository
                .findByApartmentId(apartmentId)
                .stream()
                .anyMatch(existing ->
                        existing.getFeeId().equals(feeId)
                        && existing.getFeePeriod().equalsIgnoreCase(
                                feePeriod.trim()
                        )
                        && (excludedId == null
                                || !existing.getApartmentFeeId()
                                        .equals(excludedId))
                );

        if (duplicate) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This apartment already has this fee for the selected period"
            );
        }
    }

    // Convert Entity to Response DTO
    private ApartmentFeeResponse convertToResponse(
            ApartmentFee apartmentFee
    ) {
        return new ApartmentFeeResponse(
                apartmentFee.getApartmentFeeId(),
                apartmentFee.getApartmentId(),
                apartmentFee.getFeeId(),
                apartmentFee.getFeePeriod(),
                apartmentFee.getAmountDue(),
                apartmentFee.getDueDate(),
                apartmentFee.getPaymentStatus()
        );
    }
}
