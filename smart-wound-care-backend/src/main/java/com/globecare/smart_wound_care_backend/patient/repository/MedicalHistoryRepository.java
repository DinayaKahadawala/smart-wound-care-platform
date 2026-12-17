package com.globecare.smart_wound_care_backend.patient.repository;

import com.globecare.smart_wound_care_backend.patient.entity.MedicalHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MedicalHistoryRepository extends JpaRepository<MedicalHistory, Long> {
    List<MedicalHistory> findByPatientIdOrderByCreatedAtDesc(String patientId);
}