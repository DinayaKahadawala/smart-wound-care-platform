package com.globecare.smart_wound_care_backend.clinical.repository;

import com.globecare.smart_wound_care_backend.clinical.entity.WoundAssessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WoundAssessmentRepository extends JpaRepository<WoundAssessment, Long> {
    List<WoundAssessment> findByWoundCaseIdOrderByAssessmentDateDesc(Long woundCaseId);
    List<WoundAssessment> findByWoundCaseIdOrderByAssessmentDateAsc(Long woundCaseId);
}