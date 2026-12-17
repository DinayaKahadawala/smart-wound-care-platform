package com.globecare.smart_wound_care_backend.clinical.repository;

import com.globecare.smart_wound_care_backend.clinical.entity.HealingProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HealingProgressRepository extends JpaRepository<HealingProgress, Long> {
    List<HealingProgress> findByAssessmentIdOrderByRecordedAtDesc(Long assessmentId);
}