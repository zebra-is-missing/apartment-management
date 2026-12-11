
package com.apartment.backend.apartment.service;

import com.apartment.backend.apartment.dto.ApartmentRequest;
import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.repository.ApartmentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class ApartmentService {

    private final ApartmentRepository repository;

    public ApartmentService(ApartmentRepository repository) {
        this.repository = repository;
    }

    // GET: Danh sách căn hộ
    public List<Apartment> getAll() {
        return repository.findAll();
    }

    // GET: Chi tiết căn hộ
    public Apartment getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy căn hộ"
                ));
    }

    private String normalize(String value) {
        return value.trim().toUpperCase(Locale.ROOT);
    }

    // POST: Thêm căn hộ
    public Apartment create(ApartmentRequest request) {
        String number = normalize(request.getApartmentNumber());

        if (repository.existsByApartmentNumber(number)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Số căn hộ đã tồn tại"
            );
        }

        Apartment apartment = new Apartment();
        applyDetails(apartment, number, request);
        return repository.save(apartment);
    }

    // PUT: Cập nhật căn hộ
    @Transactional
    public Apartment update(Long id, ApartmentRequest request) {
        Apartment apartment = getForUpdate(id);
        String number = normalize(request.getApartmentNumber());
        if (!number.equals(apartment.getApartmentNumber()) && repository.hasReferences(id) != 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Căn hộ đã có lịch sử cư trú hoặc thu phí. Mã căn hộ cần được giữ nguyên.");
        }

        if (repository.existsByApartmentNumberAndIdNot(number, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Số căn hộ đã tồn tại"
            );
        }

        if ((request.getMotorbikeCount() != null
                && request.getMotorbikeCount().longValue() < repository.countRegisteredVehicles(id, "MOTORBIKE"))
                || (request.getCarCount() != null
                && request.getCarCount().longValue() < repository.countRegisteredVehicles(id, "CAR"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Số lượng xe không thể thấp hơn số biển số đang đăng ký.");
        }
        applyDetails(apartment, number, request);
        return repository.save(apartment);
    }

    private void applyDetails(Apartment apartment, String number, ApartmentRequest request) {
        apartment.setApartmentNumber(number);
        apartment.setFloor(request.getFloor());
        apartment.setArea(request.getArea());
        apartment.setApartmentType(request.getApartmentType());
        if (request.getMotorbikeCount() != null) {
            apartment.setMotorbikeCount(request.getMotorbikeCount().intValueExact());
        }
        if (request.getCarCount() != null) {
            apartment.setCarCount(request.getCarCount().intValueExact());
        }
    }

    // DELETE: Xóa căn hộ
    @Transactional
    public void delete(Long id) {
        Apartment apartment = getForUpdate(id);
        if (repository.hasReferences(id) != 0) {
            throw apartmentInUse();
        }
        try {
            repository.delete(apartment);
            repository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw apartmentInUse();
        }
    }

    private Apartment getForUpdate(Long id) {
        return repository.findForUpdate(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy căn hộ"));
    }

    private ResponseStatusException apartmentInUse() {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "Chỉ có thể xóa căn hộ nhập nhầm chưa có lịch sử cư trú, đăng ký xe hoặc thu phí.");
    }
}
