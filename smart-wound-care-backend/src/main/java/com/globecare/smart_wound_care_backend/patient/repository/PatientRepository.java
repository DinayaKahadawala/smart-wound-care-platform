package com.globecare.smart_wound_care_backend.patient.repository;

import com.globecare.smart_wound_care_backend.patient.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, String> {

    Optional<Patient> findByNic(String nic);

    boolean existsByNic(String nic);

    Optional<Patient> findByContactNumberAndFirstNameIgnoreCaseAndLastNameIgnoreCase(
            String contactNumber, String firstName, String lastName);

    @Query("SELECT p FROM Patient p WHERE " +
            "LOWER(p.firstName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(p.lastName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "p.nic LIKE CONCAT('%', :keyword, '%') OR " +
            "p.contactNumber LIKE CONCAT('%', :keyword, '%') OR " +
            "p.patientId LIKE CONCAT('%', :keyword, '%')")
    List<Patient> searchPatients(@Param("keyword") String keyword);

    List<Patient> findByIsActiveTrue();

    List<Patient> findByIsActiveFalse();

    // ===== Added for Epic 4 (Admin/Billing) Analytics & Reports =====

    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    List<Patient> findByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query("SELECT p.gender, COUNT(p) FROM Patient p GROUP BY p.gender")
    List<Object[]> countPatientsByGender();
}