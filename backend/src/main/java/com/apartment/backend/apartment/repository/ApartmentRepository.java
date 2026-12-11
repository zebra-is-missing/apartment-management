
package com.apartment.backend.apartment.repository;

import com.apartment.backend.apartment.entity.Apartment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ApartmentRepository
        extends JpaRepository<Apartment, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Apartment a where a.id = :id")
    Optional<Apartment> findForUpdate(@Param("id") Long id);

    @Query(value = """
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM apartment_residents WHERE apartment_id = :id
                UNION ALL SELECT 1 FROM apartment_fees WHERE apartment_id = :id
                UNION ALL SELECT 1 FROM payments WHERE apartment_id = :id
                UNION ALL SELECT 1 FROM apartment_vehicles WHERE apartment_id = :id
            ) THEN 1 ELSE 0 END
            """, nativeQuery = true)
    int hasReferences(@Param("id") Long id);

    @Query(value = """
            SELECT COUNT(*) FROM apartment_vehicles
            WHERE apartment_id = :id AND vehicle_type = :type AND cancelled_on IS NULL
            """, nativeQuery = true)
    long countRegisteredVehicles(@Param("id") Long id, @Param("type") String type);

    boolean existsByApartmentNumber(String apartmentNumber);

    boolean existsByApartmentNumberAndIdNot(
            String apartmentNumber,
            Long id
    );
}
