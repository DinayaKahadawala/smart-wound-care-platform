package com.globecare.smart_wound_care_backend.clinical.repository;

import com.globecare.smart_wound_care_backend.clinical.entity.DressingRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DressingRecordRepository extends JpaRepository<DressingRecord, Long> {
    List<DressingRecord> findByAssessmentId(Long assessmentId);
}