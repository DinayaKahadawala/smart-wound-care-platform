package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ActivateAccountRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ChangePasswordRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientLoginRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientLoginResponse;
import com.globecare.smart_wound_care_backend.patient.service.PatientAccountService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/patient-accounts")
public class PatientAccountController {

    @Autowired
    private PatientAccountService patientAccountService;

    @PostMapping("/activate")
    public ApiResponse<PatientLoginResponse> activate(@Valid @RequestBody ActivateAccountRequest request) {
        return ApiResponse.success("Account activated successfully", patientAccountService.activateAccount(request));
    }

    @PostMapping("/login")
    public ApiResponse<PatientLoginResponse> login(@Valid @RequestBody PatientLoginRequest request) {
        return ApiResponse.success("Login successful", patientAccountService.login(request));
    }

    @PostMapping("/change-password")
    public ApiResponse<String> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        patientAccountService.changePassword(request);
        return ApiResponse.success("Password changed successfully", null);
    }
}