package com.globecare.smart_wound_care_backend.visit.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Represents a patient's position and progress in the consultation queue
 * for Epic 3: Smart Appointment, Queue and Patient Visit Management.
 *
 * Queue data is stored in the separate Epic 3 Sprint 1 database.
 * Patient and doctor references are stored as identifiers so this module
 * does not create direct JPA relationships with databases owned by
 * other team members.
 */
@Entity
@Table(name = "queue_entries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QueueEntry {

    /**
     * Internal primary key for the queue record.
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Branch where the queue entry belongs.
     * GAL001 represents the Galle pilot branch.
     */
    @NotBlank(message = "Branch ID is required")
    @Builder.Default
    @Column(nullable = false, length = 20)
    private String branchId = "GAL001";

    /**
     * Identifies the patient in the Patient Management module.
     */
    @NotBlank(message = "Patient ID is required")
    @Column(nullable = false, length = 50)
    private String patientId;

    /**
     * Identifies the doctor responsible for the consultation.
     */
    @NotBlank(message = "Doctor ID is required")
    @Column(nullable = false, length = 50)
    private String doctorId;

    /**
     * Optional appointment reference.
     *
     * This stores the appointment database ID created by this Epic 3 module.
     * It may be nullable if walk-in support is introduced.
     */
    @Column
    private Long appointmentId;

    /**
     * Token assigned to the patient during check-in.
     * Example: Q001
     */
    @NotBlank(message = "Queue token is required")
    @Column(nullable = false, length = 30)
    private String queueToken;

    /**
     * Current numerical position of the patient in the queue.
     */
    @NotNull(message = "Queue position is required")
    @Column(nullable = false)
    private Integer queuePosition;

    /**
     * Current stage of the patient in the queue lifecycle.
     */
    @NotNull(message = "Queue status is required")
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private QueueStatus status = QueueStatus.WAITING;

    /**
     * Priority level used to support normal and urgent patients.
     */
    @NotNull(message = "Queue priority is required")
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QueuePriority priority = QueuePriority.NORMAL;

    /**
     * Time when the patient was checked in and entered the queue.
     */
    @Column(nullable = false)
    private LocalDateTime checkedInAt;

    /**
     * Time when the patient was called by the doctor or staff.
     */
    private LocalDateTime calledAt;

    /**
     * Time when the consultation actually started.
     */
    private LocalDateTime consultationStartedAt;

    /**
     * Time when the consultation/queue visit was completed.
     */
    private LocalDateTime completedAt;

    /**
     * Timestamp when this queue record was created.
     */
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Timestamp when this queue record was last updated.
     */
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Automatically initializes timestamps before the first insert.
     */
    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();

        if (checkedInAt == null) {
            checkedInAt = now;
        }

        createdAt = now;
        updatedAt = now;
    }

    /**
     * Automatically updates the last-modified timestamp.
     */
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /**
     * Queue lifecycle states.
     *
     * REMOVED represents a patient intentionally removed
     * from the active queue by the receptionist.
     * The database record is retained for history.
     */
    public enum QueueStatus {
        WAITING,
        CALLED,
        IN_CONSULTATION,
        SKIPPED,
        COMPLETED,
        NO_SHOW,
        REMOVED
    }

    /**
     * Queue priority levels.
     */
    public enum QueuePriority {
        NORMAL,
        URGENT
    }
}