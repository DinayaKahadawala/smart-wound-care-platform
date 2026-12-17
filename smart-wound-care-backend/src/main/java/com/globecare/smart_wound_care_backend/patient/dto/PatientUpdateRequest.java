package com.globecare.smart_wound_care_backend.patient.dto;

import jakarta.validation.constraints.Pattern;

public class PatientUpdateRequest {

    private String address;

    @Pattern(regexp = "^[0-9]{10}$", message = "Contact number must be exactly 10 digits")
    private String contactNumber;

    @Pattern(regexp = "^[A-Za-z\\s'-]*$", message = "Emergency contact name can only contain letters")
    private String emergencyContactName;

    @Pattern(regexp = "^([0-9]{10})?$", message = "Emergency contact number must be exactly 10 digits")
    private String emergencyContactNumber;

    private String emergencyContactRelation;

    private Boolean diabeticStatus;

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }

    public String getEmergencyContactName() { return emergencyContactName; }
    public void setEmergencyContactName(String emergencyContactName) { this.emergencyContactName = emergencyContactName; }

    public String getEmergencyContactNumber() { return emergencyContactNumber; }
    public void setEmergencyContactNumber(String emergencyContactNumber) { this.emergencyContactNumber = emergencyContactNumber; }

    public String getEmergencyContactRelation() { return emergencyContactRelation; }
    public void setEmergencyContactRelation(String emergencyContactRelation) { this.emergencyContactRelation = emergencyContactRelation; }

    public Boolean getDiabeticStatus() { return diabeticStatus; }
    public void setDiabeticStatus(Boolean diabeticStatus) { this.diabeticStatus = diabeticStatus; }
}