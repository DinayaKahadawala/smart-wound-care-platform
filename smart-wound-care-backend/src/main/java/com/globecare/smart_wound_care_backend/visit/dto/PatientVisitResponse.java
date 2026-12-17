package com.globecare.smart_wound_care_backend.visit.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Response DTO returned after patient visit details
 * are recorded or retrieved.
 *
 * Used for SA-15:
 * Record Visit Details.
 */
public class PatientVisitResponse {

    private Long id;

    private String branchId;

    private Long queueEntryId;

    private Long appointmentId;

    private String patientId;

    private String doctorId;

    private LocalDate visitDate;

    private String visitNotes;

    private Boolean followUpRequired;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;


    // =====================================================
    // CONSTRUCTORS
    // =====================================================

    public PatientVisitResponse() {
    }

    public PatientVisitResponse(
            Long id,
            String branchId,
            Long queueEntryId,
            Long appointmentId,
            String patientId,
            String doctorId,
            LocalDate visitDate,
            String visitNotes,
            Boolean followUpRequired,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.branchId = branchId;
        this.queueEntryId = queueEntryId;
        this.appointmentId = appointmentId;
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.visitDate = visitDate;
        this.visitNotes = visitNotes;
        this.followUpRequired = followUpRequired;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }


    // =====================================================
    // GETTERS AND SETTERS
    // =====================================================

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

    public Long getQueueEntryId() {
        return queueEntryId;
    }

    public void setQueueEntryId(Long queueEntryId) {
        this.queueEntryId = queueEntryId;
    }

    public Long getAppointmentId() {
        return appointmentId;
    }

    public void setAppointmentId(Long appointmentId) {
        this.appointmentId = appointmentId;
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

    public LocalDate getVisitDate() {
        return visitDate;
    }

    public void setVisitDate(LocalDate visitDate) {
        this.visitDate = visitDate;
    }

    public String getVisitNotes() {
        return visitNotes;
    }

    public void setVisitNotes(String visitNotes) {
        this.visitNotes = visitNotes;
    }

    public Boolean getFollowUpRequired() {
        return followUpRequired;
    }

    public void setFollowUpRequired(Boolean followUpRequired) {
        this.followUpRequired = followUpRequired;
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
