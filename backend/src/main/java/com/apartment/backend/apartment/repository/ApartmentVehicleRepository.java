package com.apartment.backend.apartment.repository;

import com.apartment.backend.apartment.entity.ApartmentVehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ApartmentVehicleRepository extends JpaRepository<ApartmentVehicle, Long> {
    List<ApartmentVehicle> findByApartmentIdOrderByRegisteredOnDescIdDesc(Long apartmentId);
    Optional<ApartmentVehicle> findByIdAndApartmentId(Long id, Long apartmentId);
}
