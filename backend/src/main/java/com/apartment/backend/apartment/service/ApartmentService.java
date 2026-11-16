
package com.apartment.backend.apartment.service;

import com.apartment.backend.apartment.dto.ApartmentRequest;
import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.repository.ApartmentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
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
        apartment.setApartmentNumber(number);
        apartment.setFloor(request.getFloor());
        apartment.setArea(request.getArea());
        apartment.setApartmentType(request.getApartmentType());

        return repository.save(apartment);
    }

    // PUT: Cập nhật căn hộ
    public Apartment update(Long id, ApartmentRequest request) {
        Apartment apartment = getById(id);
        String number = normalize(request.getApartmentNumber());

        if (repository.existsByApartmentNumberAndIdNot(number, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Số căn hộ đã tồn tại"
            );
        }

        apartment.setApartmentNumber(number);
        apartment.setFloor(request.getFloor());
        apartment.setArea(request.getArea());
        apartment.setApartmentType(request.getApartmentType());

        return repository.save(apartment);
    }

    // DELETE: Xóa căn hộ
    public void delete(Long id) {
        Apartment apartment = getById(id);
        repository.delete(apartment);
    }
}
