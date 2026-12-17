package com.globecare.smart_wound_care_backend.visit.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Request DTO used when rescheduling an existing appointment.
 *
 * Only the values required for rescheduling are accepted.
 * Patient, doctor, appointment type and original appointment
 * reason remain unchanged.
 */
public class AppointmentRescheduleRequest {

    /**
     * New date selected for the appointment.
     *
     * The appointment cannot be moved to a past date.
     */
    @NotNull(message = "New appointment date is required")
    @FutureOrPresent(
            message = "New appointment date cannot be in the past"
    )
    private LocalDate appointmentDate;


    /**
     * New starting time selected for the appointment.
     */
    @NotNull(message = "New appointment time is required")
    private LocalTime appointmentTime;


    /**
     * Reason why the existing appointment
     * is being rescheduled.
     */
    @NotBlank(message = "Reschedule reason is required")
    @Size(
            max = 500,
            message = "Reschedule reason cannot exceed 500 characters"
    )
    private String rescheduleReason;


    /**
     * Default constructor required for JSON deserialization.
     */
    public AppointmentRescheduleRequest() {
    }


    /**
     * Constructor useful when creating the request manually.
     */
    public AppointmentRescheduleRequest(
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            String rescheduleReason
    ) {
        this.appointmentDate = appointmentDate;
        this.appointmentTime = appointmentTime;
        this.rescheduleReason = rescheduleReason;
    }


    public LocalDate getAppointmentDate() {
        return appointmentDate;
    }


    public void setAppointmentDate(
            LocalDate appointmentDate
    ) {
        this.appointmentDate = appointmentDate;
    }


    public LocalTime getAppointmentTime() {
        return appointmentTime;
    }


    public void setAppointmentTime(
            LocalTime appointmentTime
    ) {
        this.appointmentTime = appointmentTime;
    }


    public String getRescheduleReason() {
        return rescheduleReason;
    }


    public void setRescheduleReason(
            String rescheduleReason
    ) {
        this.rescheduleReason = rescheduleReason;
    }
}
