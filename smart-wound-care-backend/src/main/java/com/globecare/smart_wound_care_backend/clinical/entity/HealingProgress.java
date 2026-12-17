package com.globecare.smart_wound_care_backend.clinical.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "healing_progress")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HealingProgress {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "progress_id")
    private Long id;

    @Column(name = "assessment_id", nullable = false)
    private Long assessmentId;

    @Column(name = "assessment_date")
    private LocalDateTime assessmentDate;

    @Column(name = "wound_area")
    private Double currentArea;

    @Column(name = "improvement_status")
    private String improvementStatus;

    @Column(name = "comments")
    private String comments;

    private Double previousArea;
    private Double percentageChange;
    private LocalDateTime recordedAt;
}