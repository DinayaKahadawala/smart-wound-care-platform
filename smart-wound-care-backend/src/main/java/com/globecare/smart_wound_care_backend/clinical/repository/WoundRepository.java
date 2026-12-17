package com.globecare.smart_wound_care_backend.clinical.repository;

import com.globecare.smart_wound_care_backend.clinical.entity.Wound;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WoundRepository extends JpaRepository<Wound, Long> {
    List<Wound> findByPatientId(String patientId);
    List<Wound> findAllByOrderByCreatedDateDesc();
    boolean existsByWoundId(String woundId);
    Optional<Wound> findByWoundId(String woundId);
    List<Wound> findByStatus(String status);
}