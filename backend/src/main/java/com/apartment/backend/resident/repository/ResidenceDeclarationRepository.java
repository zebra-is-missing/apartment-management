package com.apartment.backend.resident.repository;

import com.apartment.backend.resident.entity.ResidenceDeclaration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResidenceDeclarationRepository extends JpaRepository<ResidenceDeclaration, Long> {
    List<ResidenceDeclaration> findByResidentIdOrderByStartDateDescIdDesc(Long residentId);
    Optional<ResidenceDeclaration> findByIdAndResidentId(Long id, Long residentId);
    boolean existsByResidentId(Long residentId);
}
