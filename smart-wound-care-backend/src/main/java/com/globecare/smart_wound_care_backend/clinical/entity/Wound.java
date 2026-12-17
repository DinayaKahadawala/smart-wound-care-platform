package com.globecare.smart_wound_care_backend.clinical.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "wound")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Wound {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "wound_id")
    private Long id;

    // Real patient/doctor IDs from the shared system, e.g. "PT-2026-0005" / "D001".
    // Stored as plain strings, not JPA relations, matching how Appointment.java
    // in the Visit module decouples modules from each other.
    @Column(name = "patient_id", nullable = false)
    private String patientId;

    @Column(name = "doctor_id")
    private String doctorId;

    @Column(name = "wound_reference_id", nullable = false, unique = true)
    private String woundId;

    @Column(name = "location", nullable = false)
    private String woundLocation;

    @Column(name = "wound_type")
    private String woundType;

    @Column(name = "onset_date")
    private LocalDate onSetDate;

    @Column(name = "status", nullable = false)
    private String status; // ACTIVE, HEALED, CLOSED

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdDate;

    private LocalDateTime closedDate;
}