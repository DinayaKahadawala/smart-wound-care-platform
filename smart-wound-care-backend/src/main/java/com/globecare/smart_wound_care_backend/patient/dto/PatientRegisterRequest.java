package com.globecare.smart_wound_care_backend.patient.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;

public class PatientRegisterRequest {

    @NotBlank(message = "First name is required")
    @Pattern(regexp = "^[A-Za-z\\s'-]+$", message = "First name can only contain letters")
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Pattern(regexp = "^[A-Za-z\\s'-]+$", message = "Last name can only contain letters")
    private String lastName;

    @NotBlank(message = "NIC is required")
    @Pattern(regexp = "^([0-9]{12}|[0-9]{9}[VvXx])$",
            message = "NIC must be 12 digits, or 9 digits followed by V (old format)")
    private String nic;

    private LocalDate dateOfBirth;

    private String gender;

    private String address;

    @NotBlank(message = "Contact number is required")
    @Pattern(regexp = "^[0-9]{10}$", message = "Contact number must be exactly 10 digits")
    private String contactNumber;

    private Boolean diabeticStatus;

    @Pattern(regexp = "^[A-Za-z\\s'-]*$", message = "Emergency contact name can only contain letters")
    private String emergencyContactName;

    @Pattern(regexp = "^([0-9]{10})?$", message = "Emergency contact number must be exactly 10 digits")
    private String emergencyContactNumber;

    @Pattern(regexp = "^[A-Za-z\\s'-]*$", message = "Relationship can only contain letters")
    private String emergencyContactRelation;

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
}