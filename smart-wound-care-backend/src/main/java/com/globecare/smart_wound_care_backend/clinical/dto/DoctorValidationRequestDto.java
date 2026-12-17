package com.globecare.smart_wound_care_backend.clinical.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DoctorValidationRequestDto {
    @NotBlank(message = "Doctor / Reviewer name is required")
    private String validatedBy;

    @NotBlank(message = "Validation status is required (VALIDATED or REJECTED_REVISION)")
    private String validationStatus;

    private String validationNotes;
}