package com.globecare.smart_wound_care_backend.patient.dto;

public class FollowUpStatusUpdateRequest {
    private String status; // PENDING, SCHEDULED, COMPLETED, MISSED
    private String notes;

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}