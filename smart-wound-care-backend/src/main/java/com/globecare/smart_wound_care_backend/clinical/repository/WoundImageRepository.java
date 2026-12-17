package com.globecare.smart_wound_care_backend.clinical.repository;

import com.globecare.smart_wound_care_backend.clinical.entity.WoundImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WoundImageRepository extends JpaRepository<WoundImage, Long> {
    List<WoundImage> findByWoundCaseIdAndActiveTrue(Long woundCaseId);
    List<WoundImage> findByWoundCaseId(Long woundCaseId);

}