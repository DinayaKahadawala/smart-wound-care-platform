package com.globecare.smart_wound_care_backend.patient.repository;

import com.globecare.smart_wound_care_backend.patient.entity.PatientAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PatientAccountRepository extends JpaRepository<PatientAccount, Long> {
    Optional<PatientAccount> findByPatientId(String patientId);
    Optional<PatientAccount> findByUsername(String username);
    boolean existsByUsername(String username);
}