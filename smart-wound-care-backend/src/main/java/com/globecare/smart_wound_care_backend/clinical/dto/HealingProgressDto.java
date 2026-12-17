package com.globecare.smart_wound_care_backend.clinical.dto;

import lombok.Data;
import java.util.List;

@Data
public class HealingProgressDto {
    private Long woundCaseId;
    private List<WoundAssessmentDto> assessments;
}