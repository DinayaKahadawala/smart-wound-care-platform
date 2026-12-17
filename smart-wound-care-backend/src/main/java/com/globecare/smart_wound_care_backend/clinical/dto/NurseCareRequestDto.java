package com.globecare.smart_wound_care_backend.clinical.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class NurseCareRequestDto {
    @NotBlank(message = "Nurse ID is required")
    private String nurseId;

    @NotBlank(message = "Nurse notes are required to complete the dressing")
    private String nurseNotes;
}