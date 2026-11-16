
package com.apartment.backend.apartment.repository;

import com.apartment.backend.apartment.entity.Apartment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApartmentRepository
        extends JpaRepository<Apartment, Long> {

    boolean existsByApartmentNumber(String apartmentNumber);

    boolean existsByApartmentNumberAndIdNot(
            String apartmentNumber,
            Long id
    );
}
