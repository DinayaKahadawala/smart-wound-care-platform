package com.globecare.smart_wound_care_backend.clinical.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class WoundDto {
    private Long id;

    @NotBlank(message = "Patient ID is required")
    private String patientId;

    private String woundId;
    private String woundLocation;

    private String woundType;
    private String status;
    private LocalDateTime createdDate;
    private LocalDateTime closedDate;
}