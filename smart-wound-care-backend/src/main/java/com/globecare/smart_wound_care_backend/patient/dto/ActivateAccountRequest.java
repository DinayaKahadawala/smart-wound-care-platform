package com.globecare.smart_wound_care_backend.patient.dto;

import jakarta.validation.constraints.NotBlank;

public class ActivateAccountRequest {

    @NotBlank(message = "Patient ID is required")
    private String patientId;

    @NotBlank(message = "Access code is required")
    private String tempCode;

    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Password is required")
    private String password;

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getTempCode() { return tempCode; }
    public void setTempCode(String tempCode) { this.tempCode = tempCode; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}