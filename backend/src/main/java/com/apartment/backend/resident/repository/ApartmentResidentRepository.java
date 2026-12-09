package com.apartment.backend.resident.repository;

import com.apartment.backend.resident.entity.ApartmentResident;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApartmentResidentRepository extends JpaRepository<ApartmentResident, Long> {

    List<ApartmentResident> findByResident_Id(Long residentId);

    List<ApartmentResident> findByApartment_Id(Long apartmentId);

    void deleteByResident_Id(Long residentId);
}