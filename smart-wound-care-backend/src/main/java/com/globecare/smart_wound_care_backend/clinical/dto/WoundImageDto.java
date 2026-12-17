package com.globecare.smart_wound_care_backend.clinical.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class WoundImageDto {
    private Long id;
    private Long woundCaseId;
    private String imageUrl;
    private LocalDateTime uploadDate;
    private String uploadedBy;
    private String description;
    private Boolean active;
}