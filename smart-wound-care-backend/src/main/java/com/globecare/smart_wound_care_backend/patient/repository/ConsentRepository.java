package com.globecare.smart_wound_care_backend.patient.repository;

import com.globecare.smart_wound_care_backend.patient.entity.Consent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConsentRepository extends JpaRepository<Consent, Long> {
    List<Consent> findByPatientId(String patientId);
    List<Consent> findByPatientIdAndStatus(String patientId, String status);
}