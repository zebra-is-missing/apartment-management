package com.apartment.backend.fee.service;

import com.apartment.backend.fee.dto.FeeRequest;
import com.apartment.backend.fee.dto.FeeResponse;
import com.apartment.backend.fee.entity.Fee;
import com.apartment.backend.fee.repository.FeeRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class FeeService {

    private final FeeRepository feeRepository;

    public FeeService(FeeRepository feeRepository) {
        this.feeRepository = feeRepository;
    }

    // Get all fees
    @Transactional(readOnly = true)
    public List<FeeResponse> getAllFees() {
        return feeRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Get fee by ID
    @Transactional(readOnly = true)
    public FeeResponse getFeeById(Long id) {
        Fee fee = findFeeById(id);
        return convertToResponse(fee);
    }

    // Create a new fee
    public FeeResponse createFee(FeeRequest request) {

        if (feeRepository.existsByFeeNameIgnoreCase(
                request.getFeeName().trim())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Fee name already exists"
            );
        }

        Fee fee = new Fee();

        fee.setFeeName(request.getFeeName().trim());
        fee.setFeeCategory(request.getFeeCategory());
        fee.setCalculationType(request.getCalculationType());
        fee.setUnitPrice(request.getUnitPrice());
        fee.setIsActive(
                request.getIsActive() == null
                        ? true
                        : request.getIsActive()
        );
        fee.setDescription(request.getDescription());

        Fee savedFee = feeRepository.save(fee);

        return convertToResponse(savedFee);
    }

    // Update an existing fee
    public FeeResponse updateFee(Long id, FeeRequest request) {

        Fee fee = findFeeById(id);
        rejectCollectionTemplate(fee);

        boolean duplicateName = feeRepository
                .findByFeeNameContainingIgnoreCase(
                        request.getFeeName().trim()
                )
                .stream()
                .anyMatch(existing ->
                        !existing.getFeeId().equals(id)
                        && existing.getFeeName().equalsIgnoreCase(
                                request.getFeeName().trim()
                        )
                );

        if (duplicateName) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Fee name already exists"
            );
        }

        fee.setFeeName(request.getFeeName().trim());
        fee.setFeeCategory(request.getFeeCategory());
        fee.setCalculationType(request.getCalculationType());
        fee.setUnitPrice(request.getUnitPrice());

        if (request.getIsActive() != null) {
            fee.setIsActive(request.getIsActive());
        }

        fee.setDescription(request.getDescription());

        Fee updatedFee = feeRepository.save(fee);

        return convertToResponse(updatedFee);
    }

    // Deactivate fee instead of permanently deleting it
    public void deactivateFee(Long id) {
        Fee fee = findFeeById(id);
        rejectCollectionTemplate(fee);
        fee.setIsActive(false);
        feeRepository.save(fee);
    }

    private void rejectCollectionTemplate(Fee fee) {
        if (fee.getCollectionCode() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This fee is reserved for fee collections");
        }
    }

    // Find fee or throw 404
    private Fee findFeeById(Long id) {
        return feeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Fee not found with ID: " + id
                ));
    }

    // Convert Entity to Response DTO
    private FeeResponse convertToResponse(Fee fee) {
        FeeResponse response = new FeeResponse(
                fee.getFeeId(),
                fee.getFeeName(),
                fee.getFeeCategory(),
                fee.getCalculationType(),
                fee.getUnitPrice(),
                fee.getIsActive(),
                fee.getDescription()
        );
        response.setCollectionCode(fee.getCollectionCode());
        return response;
    }
}
