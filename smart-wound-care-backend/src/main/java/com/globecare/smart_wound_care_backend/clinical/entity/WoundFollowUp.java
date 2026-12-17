package com.globecare.smart_wound_care_backend.clinical.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Renamed from FollowUp to WoundFollowUp: this schedules a recheck of one
// specific wound assessment. It is NOT the same as patient.entity.FollowUp,
// which is the doctor's general "this patient needs to come back" record.
@Entity
@Table(name = "wound_follow_up")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WoundFollowUp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "wound_follow_up_id")
    private Long id;

    @Column(name = "assessment_id", nullable = false)
    private Long assessmentId;

    @Column(name = "next_date")
    private LocalDate scheduledDate;

    @Column(name = "reason")
    private String reason;

    @Column(name = "status")
    private String status; // PENDING, COMPLETED, CANCELLED

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    private Boolean reminderSent;
    private LocalDateTime createdAt;
}