package com.globecare.smart_wound_care_backend.clinical.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class WoundAssessmentDto {
    private Long id;

    @NotNull(message = "Wound Case ID is required")
    private Long woundCaseId;

    private LocalDateTime assessmentDate;

    @NotNull(message = "Length is required")
    @Positive(message = "Length must be greater than 0 cm")
    private Double length;

    @NotNull(message = "Width is required")
    @Positive(message = "Width must be greater than 0 cm")
    private Double width;

    @PositiveOrZero(message = "Depth cannot be negative")
    private Double depth;

    private Double area;
    private String tissueType;
    private String woundBedCondition;
    private String exudateLevel;
    private String exudateType;
    private String odor;
    private String periwoundCondition;

    @Min(value = 0, message = "Pain score cannot be less than 0")
    @Max(value = 10, message = "Pain score cannot exceed 10")
    private Integer painLevel;

    private String infectionIndicators;
    private String clinicalNotes;
    private String assessedBy;

    private String woundLocation;
    private String woundType;
    private String woundEdges;
    private String treatmentDetails;
    private String nurseNotes;
    private String doctorNotes;
    private String nurseId;

    @Min(value = 0, message = "Granulation percentage cannot be negative")
    @Max(value = 100, message = "Granulation percentage cannot exceed 100")
    private Integer granulationPercent;

    @Min(value = 0, message = "Slough percentage cannot be negative")
    @Max(value = 100, message = "Slough percentage cannot exceed 100")
    private Integer sloughPercent;

    @Min(value = 0, message = "Necrotic percentage cannot be negative")
    @Max(value = 100, message = "Necrotic percentage cannot exceed 100")
    private Integer necroticPercent;

    @Min(value = 0, message = "Epithelial percentage cannot be negative")
    @Max(value = 100, message = "Epithelial percentage cannot exceed 100")
    private Integer epithelialPercent;

    private String validationStatus;
    private String validatedBy;
    private LocalDateTime validatedDate;
    private String validationNotes;

    private Boolean followUpRequired;
    private java.time.LocalDate nextAssessmentDate;
    private String followUpReason;
    private String treatmentContinuation;
    private Boolean followUpReminder;
    private String followUpStatus;
}