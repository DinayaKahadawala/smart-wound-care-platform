package com.globecare.smart_wound_care_backend.clinical.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class TreatmentNoteDto {
    private Long id;
    private Long assessmentId;
    private LocalDateTime treatmentDate;
    private String providerName;
    private String description;
    private String instructions;

    private String followUpRequired;
    private String nextAssessmentDate;
    private String followUpReason;
    private Boolean followUpReminder;
}