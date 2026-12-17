package com.globecare.smart_wound_care_backend.patient.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "patient_account")
public class PatientAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String patientId;

    @Column(unique = true)
    private String username;

    private String passwordHash;

    @Column(nullable = false)
    private String tempCode;

    @Column(nullable = false)
    private Boolean isActivated = false;

    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime activatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getTempCode() { return tempCode; }
    public void setTempCode(String tempCode) { this.tempCode = tempCode; }

    public Boolean getIsActivated() { return isActivated; }
    public void setIsActivated(Boolean isActivated) { this.isActivated = isActivated; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getActivatedAt() { return activatedAt; }
    public void setActivatedAt(LocalDateTime activatedAt) { this.activatedAt = activatedAt; }
}