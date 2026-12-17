package com.globecare.smart_wound_care_backend.clinical.repository;

import com.globecare.smart_wound_care_backend.clinical.entity.TreatmentNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TreatmentNoteRepository extends JpaRepository<TreatmentNote, Long> {
    List<TreatmentNote> findByAssessmentIdOrderByTreatmentDateDesc(Long assessmentId);
}