package com.globecare.smart_wound_care_backend.visit.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Stores operational details about a patient's completed
 * or ongoing visit for Epic 3:
 * Smart Appointment, Queue and Patient Visit Management.
 *
 * Detailed clinical and wound-care information belongs to
 * the relevant clinical modules. This entity stores only
 * visit-related information required by Epic 3.
 */
@Entity
@Table(name = "patient_visits")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PatientVisit {

    /**
     * Internal primary key of the visit record.
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Branch where the visit took place.
     * GAL001 represents the Galle pilot branch.
     */
    @NotBlank(message = "Branch ID is required")
    @Builder.Default
    @Column(nullable = false, length = 20)
    private String branchId = "GAL001";

    /**
     * Queue entry associated with this visit.
     *
     * This allows the visit record to be traced back
     * to the patient's queue lifecycle.
     */
    @NotNull(message = "Queue entry ID is required")
    @Column(nullable = false)
    private Long queueEntryId;

    /**
     * Appointment associated with this visit.
     */
    @NotNull(message = "Appointment ID is required")
    @Column(nullable = false)
    private Long appointmentId;

    /**
     * Patient identifier from the Patient Management module.
     */
    @NotBlank(message = "Patient ID is required")
    @Column(nullable = false, length = 50)
    private String patientId;

    /**
     * Doctor responsible for the patient's consultation.
     */
    @NotBlank(message = "Doctor ID is required")
    @Column(nullable = false, length = 50)
    private String doctorId;

    /**
     * Date on which the patient visit occurred.
     */
    @NotNull(message = "Visit date is required")
    @Column(nullable = false)
    private LocalDate visitDate;

    /**
     * Relevant operational notes recorded for the visit.
     *
     * Detailed clinical or wound-care records are outside
     * the responsibility of this Epic 3 entity.
     */
    @NotBlank(message = "Visit notes are required")
    @Size(
            max = 1000,
            message = "Visit notes cannot exceed 1000 characters"
    )
    @Column(nullable = false, length = 1000)
    private String visitNotes;

    /**
     * Indicates whether another appointment is required
     * after this visit.
     *
     * This supports SA-16:
     * Schedule Follow-Up Appointment.
     */
    @NotNull(message = "Follow-up requirement is required")
    @Builder.Default
    @Column(nullable = false)
    private Boolean followUpRequired = false;

    /**
     * Indicates whether the required follow-up appointment
     * has already been scheduled.
     *
     * Keeping this separate from followUpRequired preserves
     * the historical fact that the doctor requested a
     * follow-up while preventing duplicate scheduling.
     */
    @NotNull(message = "Follow-up scheduled status is required")
    @Builder.Default
    @Column(nullable = false)
    private Boolean followUpScheduled = false;

    /**
     * Timestamp when this visit record was created.
     */
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Timestamp when this visit record was last updated.
     */
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Automatically initializes the visit date and
     * timestamps before the first database insert.
     */
    @PrePersist
    protected void onCreate() {

        LocalDateTime now = LocalDateTime.now();

        if (visitDate == null) {
            visitDate = LocalDate.now();
        }

        if (followUpRequired == null) {
            followUpRequired = false;
        }

        if (followUpScheduled == null) {
            followUpScheduled = false;
        }

        createdAt = now;
        updatedAt = now;
    }

    /**
     * Automatically updates the modification timestamp.
     */
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}