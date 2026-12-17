package com.globecare.smart_wound_care_backend.clinical.service;

import com.globecare.smart_wound_care_backend.clinical.dto.HealingProgressDto;
import com.globecare.smart_wound_care_backend.clinical.dto.WoundAssessmentDto;
import com.globecare.smart_wound_care_backend.clinical.entity.WoundAssessment;
import com.globecare.smart_wound_care_backend.clinical.repository.WoundAssessmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HealingProgressService {
    private final WoundAssessmentRepository assessmentRepository;
    private final WoundAssessmentService assessmentService;

    public HealingProgressDto getHealingProgress(Long woundCaseId) {
        List<WoundAssessment> assessments = assessmentRepository.findByWoundCaseIdOrderByAssessmentDateAsc(woundCaseId);

        List<WoundAssessmentDto> dtoList = assessments.stream()
                .map(a -> assessmentService.getAssessmentById(a.getId()))
                .collect(Collectors.toList());

        HealingProgressDto dto = new HealingProgressDto();
        dto.setWoundCaseId(woundCaseId);
        dto.setAssessments(dtoList);
        return dto;
    }
}