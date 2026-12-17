package com.globecare.smart_wound_care_backend.visit.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * Represents an appointment handled by Epic 3:
 * Smart Appointment, Queue and Patient Visit Management.
 *
 * Sprint 1 uses a separate database for this epic.
 * Because the Patient and Doctor modules are maintained separately,
 * this entity stores their identifiers instead of creating direct
 * JPA relationships to entities owned by other modules.
 */
@Entity
@Table(name = "appointments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Appointment {

    /**
     * Internal database primary key.
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Identifies the branch where the appointment belongs.
     * GAL001 represents the Galle pilot branch.
     */
    @NotBlank(message = "Branch ID is required")
    @Builder.Default
    @Column(nullable = false, length = 20)
    private String branchId = "GAL001";

    /**
     * References a patient managed by the Patient Management module.
     *
     * A String identifier is intentionally used instead of @ManyToOne
     * because Epic 3 uses a separate database during Sprint 1.
     */
    @NotBlank(message = "Patient ID is required")
    @Column(nullable = false, length = 50)
    private String patientId;

    /**
     * References the doctor assigned to this appointment.
     *
     * A String identifier avoids tight database coupling with
     * another module while still allowing API-level integration later.
     */
    @NotBlank(message = "Doctor ID is required")
    @Column(nullable = false, length = 50)
    private String doctorId;

    /**
     * Date on which the patient is expected to attend.
     */
    @NotNull(message = "Appointment date is required")
    @Column(nullable = false)
    private LocalDate appointmentDate;

    /**
     * Starting time of the appointment.
     */
    @NotNull(message = "Appointment time is required")
    @Column(nullable = false)
    private LocalTime appointmentTime;

    /**
     * Type of appointment.
     */
    @NotNull(message = "Appointment type is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AppointmentType appointmentType;

    /**
     * Main reason for the appointment.
     */
    @NotBlank(message = "Appointment reason is required")
    @Size(max = 500, message = "Appointment reason cannot exceed 500 characters")
    @Column(nullable = false, length = 500)
    private String reason;

    /**
     * Current lifecycle state of the appointment.
     */
    @NotNull(message = "Appointment status is required")
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AppointmentStatus status = AppointmentStatus.SCHEDULED;

    /**
     * Reason recorded when an appointment is rescheduled.
     */
    @Size(max = 500, message = "Reschedule reason cannot exceed 500 characters")
    @Column(length = 500)
    private String rescheduleReason;

    /**
     * Reason recorded when an appointment is cancelled.
     *
     * The appointment is not physically deleted so that
     * cancellation history is preserved.
     */
    @Size(max = 500, message = "Cancellation reason cannot exceed 500 characters")
    @Column(length = 500)
    private String cancellationReason;

    /**
     * Timestamp when the appointment record was first created.
     */
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Timestamp when the appointment record was last updated.
     */
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Automatically sets audit timestamps before the first insert.
     */
    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    /**
     * Automatically refreshes the update timestamp before an update.
     */
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /**
     * Supported appointment categories for Sprint 1.
     */
    public enum AppointmentType {
        STANDARD,
        FOLLOW_UP,
        URGENT
    }

    /**
     * Appointment lifecycle states.
     *
     * Queue-related states such as WAITING, CALLED,
     * IN_CONSULTATION and SKIPPED are intentionally kept
     * in the QueueEntry entity instead of this entity.
     */
    public enum AppointmentStatus {
        SCHEDULED,
        RESCHEDULED,
        CANCELLED,
        COMPLETED,
        NO_SHOW
    }
}
