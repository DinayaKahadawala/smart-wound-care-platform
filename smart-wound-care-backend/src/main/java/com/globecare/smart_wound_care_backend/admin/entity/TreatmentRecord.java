package com.globecare.smart_wound_care_backend.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Clinical treatment record for wound care treatments and procedures.
 *
 * User Stories:
 * -Generate treatment reports
 * -Track treatment counts and doctor workloads
 */
@Entity
@Table(name = "treatment_records")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TreatmentRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String patientId;

    @Column(nullable = false, length = 100)
    private String patientName;

    private Long doctorId;

    @Column(nullable = false, length = 100)
    private String doctorName;

    @Column(nullable = false, length = 100)
    private String woundType; // e.g. Diabetic Ulcer, Pressure Ulcer, Surgical

    @Column(nullable = false, length = 100)
    private String treatmentType; // e.g. Debridement, Dressing Change, Negative Pressure Therapy, NPWT

    @Builder.Default
    @Column(nullable = false)
    private LocalDate treatmentDate = LocalDate.now();

    private Integer durationMinutes; // Time spent (for doctor workload calculation)

    @Builder.Default
    @Column(precision = 10, scale = 2)
    private BigDecimal cost = BigDecimal.ZERO;

    @Column(length = 50)
    private String outcomeStatus; // e.g., Improving, Healed, Under Observation, Unchanged

    @Column(length = 500)
    private String clinicalNotes;

    @Builder.Default
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}