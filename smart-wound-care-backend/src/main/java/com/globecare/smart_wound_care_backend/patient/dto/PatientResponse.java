package com.globecare.smart_wound_care_backend.patient.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class PatientResponse {

    private String patientId;
    private String firstName;
    private String lastName;
    private String nic;
    private LocalDate dateOfBirth;
    private String gender;
    private String address;
    private String contactNumber;
    private Boolean diabeticStatus;
    private String emergencyContactName;
    private String emergencyContactNumber;
    private String emergencyContactRelation;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private String portalAccessCode;

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getNic() { return nic; }
    public void setNic(String nic) { this.nic = nic; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }

    public Boolean getDiabeticStatus() { return diabeticStatus; }
    public void setDiabeticStatus(Boolean diabeticStatus) { this.diabeticStatus = diabeticStatus; }

    public String getEmergencyContactName() { return emergencyContactName; }
    public void setEmergencyContactName(String emergencyContactName) { this.emergencyContactName = emergencyContactName; }

    public String getEmergencyContactNumber() { return emergencyContactNumber; }
    public void setEmergencyContactNumber(String emergencyContactNumber) { this.emergencyContactNumber = emergencyContactNumber; }

    public String getEmergencyContactRelation() { return emergencyContactRelation; }
    public void setEmergencyContactRelation(String emergencyContactRelation) { this.emergencyContactRelation = emergencyContactRelation; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public String getPortalAccessCode() { return portalAccessCode; }
    public void setPortalAccessCode(String portalAccessCode) { this.portalAccessCode = portalAccessCode; }
}