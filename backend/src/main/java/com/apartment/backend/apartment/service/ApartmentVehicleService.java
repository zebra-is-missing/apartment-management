package com.apartment.backend.apartment.service;

import com.apartment.backend.apartment.entity.Apartment;
import com.apartment.backend.apartment.entity.ApartmentVehicle;
import com.apartment.backend.apartment.entity.ApartmentVehicle.Type;
import com.apartment.backend.apartment.repository.ApartmentRepository;
import com.apartment.backend.apartment.repository.ApartmentVehicleRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
public class ApartmentVehicleService {
    private final ApartmentRepository apartments;
    private final ApartmentVehicleRepository vehicles;
    private final Clock clock;

    public ApartmentVehicleService(ApartmentRepository apartments, ApartmentVehicleRepository vehicles, Clock clock) {
        this.apartments = apartments;
        this.vehicles = vehicles;
        this.clock = clock;
    }

    public record Registry(List<ApartmentVehicle> vehicles, int unlistedMotorbikes, int unlistedCars) {}

    @Transactional(readOnly = true)
    public Registry list(Long apartmentId) {
        Apartment apartment = apartments.findById(apartmentId).orElseThrow(ApartmentVehicleService::missingApartment);
        List<ApartmentVehicle> registrations = vehicles.findByApartmentIdOrderByRegisteredOnDescIdDesc(apartmentId);
        int motorbikes = 0;
        int cars = 0;
        for (var vehicle : registrations) {
            if (vehicle.getCancelledOn() != null) continue;
            if (vehicle.getType() == Type.MOTORBIKE) motorbikes++;
            else cars++;
        }
        return new Registry(registrations, apartment.getMotorbikeCount() - motorbikes, apartment.getCarCount() - cars);
    }

    @Transactional
    public ApartmentVehicle register(Long apartmentId, String plate, Type type, String model, LocalDate day, boolean alreadyCounted) {
        Apartment apartment = lockApartment(apartmentId);
        if (day.isAfter(LocalDate.now(clock))) throw bad("Ngày đăng ký không được sau hôm nay.");
        int total = count(apartment, type);
        if (alreadyCounted) {
            if (apartments.countRegisteredVehicles(apartmentId, type.name()) >= total) {
                throw conflict("Không còn xe thuộc loại này trong số lượng cũ chưa có biển số.");
            }
        } else {
            if (total == Integer.MAX_VALUE) throw conflict("Số lượng xe đã đạt giới hạn.");
            setCount(apartment, type, total + 1);
        }
        return savePlate(new ApartmentVehicle(apartmentId, normalizePlate(plate), type, normalizeModel(model), day));
    }

    @Transactional
    public ApartmentVehicle correctDetails(Long apartmentId, Long vehicleId, String plate, String model) {
        lockApartment(apartmentId);
        ApartmentVehicle vehicle = find(apartmentId, vehicleId);
        if (vehicle.getCancelledOn() != null) throw conflict("Xe này đã ngừng đăng ký.");
        vehicle.setPlateNumber(normalizePlate(plate));
        if (model != null) vehicle.setModel(normalizeModel(model));
        return savePlate(vehicle);
    }

    @Transactional
    public void cancel(Long apartmentId, Long vehicleId) {
        Apartment apartment = lockApartment(apartmentId);
        ApartmentVehicle vehicle = find(apartmentId, vehicleId);
        if (vehicle.getCancelledOn() != null) return;
        LocalDate today = LocalDate.now(clock);
        if (today.isBefore(vehicle.getRegisteredOn())) throw conflict("Chưa đến ngày đăng ký xe.");
        int total = count(apartment, vehicle.getType());
        if (total <= 0) throw conflict("Số lượng xe cần được đối chiếu trước khi ngừng đăng ký.");
        vehicle.cancel(today);
        setCount(apartment, vehicle.getType(), total - 1);
    }

    private ApartmentVehicle savePlate(ApartmentVehicle vehicle) {
        try {
            return vehicles.saveAndFlush(vehicle);
        } catch (DataIntegrityViolationException ex) {
            throw conflict("Biển số đã có đăng ký đang hiệu lực.");
        }
    }

    private Apartment lockApartment(Long id) {
        return apartments.findForUpdate(id).orElseThrow(ApartmentVehicleService::missingApartment);
    }

    private ApartmentVehicle find(Long apartmentId, Long vehicleId) {
        return vehicles.findByIdAndApartmentId(vehicleId, apartmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đăng ký xe."));
    }

    private static String normalizePlate(String plate) {
        String normalized = plate.toUpperCase(Locale.ROOT).replaceAll("[.\\s-]", "");
        if (!normalized.matches("[A-Z0-9]{5,20}")) throw bad("Biển số phải có từ 5 đến 20 chữ cái hoặc chữ số.");
        return normalized;
    }

    private static String normalizeModel(String model) {
        return model == null || model.isBlank() ? null : model.strip();
    }

    private static int count(Apartment apartment, Type type) {
        return type == Type.MOTORBIKE ? apartment.getMotorbikeCount() : apartment.getCarCount();
    }

    private static void setCount(Apartment apartment, Type type, int count) {
        if (type == Type.MOTORBIKE) apartment.setMotorbikeCount(count);
        else apartment.setCarCount(count);
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static ResponseStatusException missingApartment() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy căn hộ.");
    }
}
