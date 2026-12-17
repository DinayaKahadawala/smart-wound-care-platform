package com.globecare.smart_wound_care_backend.visit.dto;

import com.globecare.smart_wound_care_backend.visit.entity.Appointment;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Request DTO used to receive appointment data
 * from the frontend when creating or updating an appointment.
 *
 * Using a DTO prevents the Appointment database entity
 * from being exposed directly through the API.
 */
public class AppointmentRequest {

    /**
     * Identifier of the patient requesting the appointment.

     * The Patient module is maintained separately,
     * therefore Epic 3 stores only the patient ID.
     */
    @NotBlank(message = "Patient ID is required")
    private String patientId;

    /**
     * Identifier of the doctor assigned to the appointment.
     */
    @NotBlank(message = "Doctor ID is required")
    private String doctorId;

    /**
     * Date selected for the appointment.
     *
     * FutureOrPresent prevents users from creating
     * new appointments for dates that have already passed.
     */
    @NotNull(message = "Appointment date is required")
    @FutureOrPresent(message = "Appointment date cannot be in the past")
    private LocalDate appointmentDate;

    /**
     * Starting time of the appointment.
     */
    @NotNull(message = "Appointment time is required")
    private LocalTime appointmentTime;

    /**
     * Appointment category such as STANDARD,
     * FOLLOW_UP or URGENT.
     */
    @NotNull(message = "Appointment type is required")
    private Appointment.AppointmentType appointmentType;

    /**
     * Reason why the patient requires the appointment.
     */
    @NotBlank(message = "Appointment reason is required")
    @Size(
            max = 500,
            message = "Appointment reason cannot exceed 500 characters"
    )
    private String reason;

    /**
     * Default constructor required for JSON deserialization.
     */
    public AppointmentRequest() {
    }

    /**
     * Constructor useful when creating AppointmentRequest objects manually.
     */
    public AppointmentRequest(
            String patientId,
            String doctorId,
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            Appointment.AppointmentType appointmentType,
            String reason
    ) {
        this.patientId = patientId;
        this.doctorId = doctorId;
        this.appointmentDate = appointmentDate;
        this.appointmentTime = appointmentTime;
        this.appointmentType = appointmentType;
        this.reason = reason;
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

    public LocalDate getAppointmentDate() {
        return appointmentDate;
    }

    public void setAppointmentDate(LocalDate appointmentDate) {
        this.appointmentDate = appointmentDate;
    }

    public LocalTime getAppointmentTime() {
        return appointmentTime;
    }

    public void setAppointmentTime(LocalTime appointmentTime) {
        this.appointmentTime = appointmentTime;
    }

    public Appointment.AppointmentType getAppointmentType() {
        return appointmentType;
    }

    public void setAppointmentType(
            Appointment.AppointmentType appointmentType
    ) {
        this.appointmentType = appointmentType;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
