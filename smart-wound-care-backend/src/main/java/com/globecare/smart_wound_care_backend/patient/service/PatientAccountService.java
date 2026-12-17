package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.ActivateAccountRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientLoginRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientLoginResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ChangePasswordRequest;

public interface PatientAccountService {
    String createAccountForNewPatient(String patientId);
    PatientLoginResponse activateAccount(ActivateAccountRequest request);
    PatientLoginResponse login(PatientLoginRequest request);
    void changePassword(ChangePasswordRequest request);
}