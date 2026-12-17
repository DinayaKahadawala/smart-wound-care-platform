package com.globecare.smart_wound_care_backend.visit.dto;

import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;

import java.time.LocalDateTime;

/**
 * Response DTO used to send queue information
 * from the backend to the frontend.
 *
 * It provides the information required by receptionists
 * and doctors without exposing the QueueEntry JPA entity directly.
 */
public class QueueEntryResponse {

    /**
     * Internal database ID of the queue entry.
     */
    private Long id;

    /**
     * Branch where the queue entry belongs.
     */
    private String branchId;

    /**
     * Patient associated with the queue entry.
     */
    private String patientId;

    /**
     * Doctor responsible for the consultation.
     */
    private String doctorId;

    /**
     * Appointment connected with this queue entry.
     */
    private Long appointmentId;

    /**
     * Token assigned to the patient.
     * Example: Q001
     */
    private String queueToken;

    /**
     * Patient's position in the waiting queue.
     */
    private Integer queuePosition;

    /**
     * Current queue lifecycle status.
     *
     * Examples:
     * WAITING, CALLED, IN_CONSULTATION,
     * SKIPPED, COMPLETED or NO_SHOW.
     */
    private QueueEntry.QueueStatus status;

    /**
     * Priority level of the patient.
     * Example: NORMAL or URGENT.
     */
    private QueueEntry.QueuePriority priority;

    /**
     * Time when the patient entered the queue.
     */
    private LocalDateTime checkedInAt;

    /**
     * Time when the patient was called.
     */
    private LocalDateTime calledAt;

    /**
     * Time when the consultation started.
     */
    private LocalDateTime consultationStartedAt;

    /**
     * Time when the consultation was completed.
     */
    private LocalDateTime completedAt;

    /**
     * Record creation timestamp.
     */
    private LocalDateTime createdAt;

    /**
     * Record last-updated timestamp.
     */
    private LocalDateTime updatedAt;

    /**
     * Default constructor required for object creation
     * and JSON serialization/deserialization.
     */
    public QueueEntryResponse() {
    }

    public QueueEntryResponse(
            Long id,
            String branchId,
            String patientId,
            String doctorId,
            Long appointmentId,
            String queueToken,
            Integer queuePosition,
            QueueEntry.QueueStatus status,
            QueueEntry.QueuePriority priority,
            LocalDateTime checkedInAt,
            LocalDateTime calledAt,
            LocalDateTime consultationStartedAt,
            LocalDateTime completedAt,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.branchId = branchId;
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.appointmentId = appointmentId;
        this.queueToken = queueToken;
        this.queuePosition = queuePosition;
        this.status = status;
        this.priority = priority;
        this.checkedInAt = checkedInAt;
        this.calledAt = calledAt;
        this.consultationStartedAt = consultationStartedAt;
        this.completedAt = completedAt;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBranchId() {
        return branchId;
    }

    public void setBranchId(String branchId) {
        this.branchId = branchId;
    }

    public String getPatientId() {
        return patientId;
    }

    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }

    public String getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(String doctorId) {
        this.doctorId = doctorId;
    }

    public Long getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(Long appointmentId) {
        this.appointmentId = appointmentId;
    }

    public String getQueueToken() {
        return queueToken;
    }

    public void setQueueToken(String queueToken) {
        this.queueToken = queueToken;
    }

    public Integer getQueuePosition() {
        return queuePosition;
    }

    public void setQueuePosition(Integer queuePosition) {
        this.queuePosition = queuePosition;
    }

    public QueueEntry.QueueStatus getStatus() {
        return status;
    }

    public void setStatus(QueueEntry.QueueStatus status) {
        this.status = status;
    }

    public QueueEntry.QueuePriority getPriority() {
        return priority;
    }

    public void setPriority(QueueEntry.QueuePriority priority) {
        this.priority = priority;
    }

    public LocalDateTime getCheckedInAt() {
        return checkedInAt;
    }

    public void setCheckedInAt(LocalDateTime checkedInAt) {
        this.checkedInAt = checkedInAt;
    }

    public LocalDateTime getCalledAt() {
        return calledAt;
    }

    public void setCalledAt(LocalDateTime calledAt) {
        this.calledAt = calledAt;
    }

    public LocalDateTime getConsultationStartedAt() {
        return consultationStartedAt;
    }

    public void setConsultationStartedAt(
            LocalDateTime consultationStartedAt
    ) {
        this.consultationStartedAt = consultationStartedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
