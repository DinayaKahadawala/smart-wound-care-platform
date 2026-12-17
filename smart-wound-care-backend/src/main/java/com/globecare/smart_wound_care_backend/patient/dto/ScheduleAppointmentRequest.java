package com.globecare.smart_wound_care_backend.patient.dto;

public class ScheduleAppointmentRequest {

    // books the actual appointment.
    // never duplicated here.
    private Long appointmentId;

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }
}