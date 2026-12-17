package com.globecare.smart_wound_care_backend.patient.dto;

import java.time.LocalDateTime;

public class MedicalHistorySummaryResponse {
    private String patientId;
    private String patientName;
    private LocalDateTime lastUpdated;
    private String recordedBy;

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public LocalDateTime getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(LocalDateTime lastUpdated) { this.lastUpdated = lastUpdated; }

    public String getRecordedBy() { return recordedBy; }
    public void setRecordedBy(String recordedBy) { this.recordedBy = recordedBy; }
}