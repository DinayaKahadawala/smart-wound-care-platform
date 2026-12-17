package com.globecare.smart_wound_care_backend.patient.dto;

public class PatientLoginResponse {
    private String patientId;
    private String username;

    private String token;

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
}