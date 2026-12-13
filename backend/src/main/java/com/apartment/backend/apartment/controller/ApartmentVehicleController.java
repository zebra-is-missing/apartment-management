package com.apartment.backend.apartment.controller;

import com.apartment.backend.account.security.AuthInterceptor;
import com.apartment.backend.account.security.AuthPrincipal;
import com.apartment.backend.account.security.CurrentActor;
import com.apartment.backend.fee.service.ParkingChargeService;
import jakarta.servlet.http.HttpServletRequest;
import com.apartment.backend.apartment.entity.ApartmentVehicle;
import com.apartment.backend.apartment.entity.ApartmentVehicle.Type;
import com.apartment.backend.apartment.service.ApartmentVehicleService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/apartments/{apartmentId}/vehicles")
public class ApartmentVehicleController {
    private final ApartmentVehicleService service;

    public ApartmentVehicleController(ApartmentVehicleService service) {
        this.service = service;
    }

    public record Registration(@NotBlank @Size(max = 30) String plateNumber, @NotNull Type type,
                               @Size(max = 80) String model, @NotNull LocalDate registeredOn, boolean alreadyCounted,
                               ParkingChargeService.Preview confirmedParking, UUID registrationRequestId) {}
    public record PlateCorrection(@NotBlank @Size(max = 30) String plateNumber, @Size(max = 80) String model) {}

    @GetMapping
    public ApartmentVehicleService.Registry list(@PathVariable Long apartmentId,
            @RequestAttribute(name = AuthInterceptor.AUTH_PRINCIPAL_ATTR, required = false) AuthPrincipal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        if (!principal.isAdmin()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Ban quản trị được xem đăng ký xe.");
        return service.list(apartmentId);
    }

    @GetMapping("/parking-preview")
    public ParkingChargeService.Preview parkingPreview(@PathVariable Long apartmentId, @RequestParam Type type,
            @RequestParam(defaultValue = "false") boolean alreadyCounted,
            @RequestAttribute(name = AuthInterceptor.AUTH_PRINCIPAL_ATTR, required = false) AuthPrincipal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        if (!principal.isAdmin()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Ban quản trị được xem đăng ký xe.");
        return service.preview(apartmentId, type, alreadyCounted);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApartmentVehicleService.RegistrationResult register(@PathVariable Long apartmentId,
            @Valid @RequestBody Registration registration, HttpServletRequest request) {
        return service.register(apartmentId, registration.plateNumber(), registration.type(), registration.model(),
                registration.registeredOn(), registration.alreadyCounted(), registration.confirmedParking(),
                registration.registrationRequestId(),
                CurrentActor.id(request));
    }

    @PutMapping("/{vehicleId}")
    public ApartmentVehicle update(@PathVariable Long apartmentId, @PathVariable Long vehicleId,
                                   @Valid @RequestBody PlateCorrection correction) {
        return service.correctDetails(apartmentId, vehicleId, correction.plateNumber(), correction.model());
    }

    @PostMapping("/{vehicleId}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long apartmentId, @PathVariable Long vehicleId) {
        service.cancel(apartmentId, vehicleId);
    }
}
