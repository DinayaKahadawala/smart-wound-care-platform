package com.globecare.smart_wound_care_backend.visit.dto;

import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Request DTO used when checking in a patient
 * and adding them to the consultation queue.
 *
 * Queue token and queue position are generated
 * automatically by the backend.
 */
public class QueueEntryRequest {

    /**
     * Patient identifier.
     */
    @NotBlank(message = "Patient ID is required")
    private String patientId;

    /**
     * Doctor assigned to this queue entry.
     */
    @NotBlank(message = "Doctor ID is required")
    private String doctorId;

    /**
     * Appointment linked to this queue entry.
     *
     * This may be null if walk-in support
     * is introduced later.
     */
    private Long appointmentId;

    /**
     * Queue priority.
     * Example: NORMAL or URGENT.
     */
    @NotNull(message = "Queue priority is required")
    private QueueEntry.QueuePriority priority;

    /**
     * Default constructor required for JSON deserialization.
     */
    public QueueEntryRequest() {
    }

    /**
     * Constructor useful when creating request objects manually.
     */
    public QueueEntryRequest(
            String patientId,
            String doctorId,
            Long appointmentId,
            QueueEntry.QueuePriority priority
    ) {
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.appointmentId = appointmentId;
        this.priority = priority;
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

    public QueueEntry.QueuePriority getPriority() {
        return priority;
    }

    public void setPriority(
            QueueEntry.QueuePriority priority
    ) {
        this.priority = priority;
    }
}