package com.globecare.smart_wound_care_backend.clinical.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "wound_assessment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WoundAssessment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "assessment_id")
    private Long id;

    @Column(name = "wound_id", nullable = false)
    private Long woundCaseId;

    // Real nurse/staff ID, e.g. "N001" — was a Long, now a String to match
    // the rest of the system's staffId convention.
    @Column(name = "nurse_id")
    private String nurseId;

    @CreationTimestamp
    @Column(name = "assessment_date")
    private LocalDateTime assessmentDate;

    @Column(name = "push_score")
    private Integer pushScore;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    private Double length;
    private Double width;
    private Double depth;
    private Double area;

    private String tissueType;
    private String woundBedCondition;
    private String exudateLevel;
    private String exudateType;
    private String odor;
    private String periwoundCondition;
    private Integer painLevel;
    private String infectionIndicators;

    @Column(columnDefinition = "TEXT")
    private String clinicalNotes;

    private String woundLocation;
    private String woundType;
    private String woundEdges;

    @Column(columnDefinition = "TEXT")
    private String treatmentDetails;

    @Column(columnDefinition = "TEXT")
    private String nurseNotes;

    @Column(columnDefinition = "TEXT")
    private String doctorNotes;

    // Real staff username/ID of whoever performed the assessment.
    private String assessedBy;

    // Tissue percentages (must sum to 100%)
    private Integer granulationPercent;
    private Integer sloughPercent;
    private Integer necroticPercent;
    private Integer epithelialPercent;

    // Clinical validation workflow & audit trail
    @Builder.Default
    @Column(nullable = false)
    private String validationStatus = "PENDING_VALIDATION"; // PENDING_VALIDATION, VALIDATED, REJECTED_REVISION

    private String validatedBy;
    private LocalDateTime validatedDate;

    @Column(columnDefinition = "TEXT")
    private String validationNotes;

    // Follow-up scheduling for this specific wound assessment.
    // Kept separate from the doctor's general FollowUp (patient module) —
    // this is "recheck this wound", not "come back for any reason".
    private Boolean followUpRequired;
    private java.time.LocalDate nextAssessmentDate;
    private String followUpReason;
    private String treatmentContinuation;
    private Boolean followUpReminder;
    private String followUpStatus;
}