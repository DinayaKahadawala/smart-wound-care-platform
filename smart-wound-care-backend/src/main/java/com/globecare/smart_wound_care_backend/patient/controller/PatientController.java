package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.PatientRegisterRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientResponse;
import com.globecare.smart_wound_care_backend.patient.dto.PatientUpdateRequest;
import com.globecare.smart_wound_care_backend.patient.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    @Autowired
    private PatientService patientService;

    // Register new patient
    // patient portal.
    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping
    public ApiResponse<PatientResponse> registerPatient(@Valid @RequestBody PatientRegisterRequest request) {
        PatientResponse response = patientService.registerPatient(request);
        return ApiResponse.success("Patient registered successfully", response);
    }

    //Search patients (also used to check duplicates before registering)

    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/search")
    public ApiResponse<List<PatientResponse>> searchPatients(@RequestParam String keyword) {
        List<PatientResponse> results = patientService.searchPatients(keyword);
        return ApiResponse.success("Search completed", results);
    }

    // View patient profile — staff can view any patient; a patient

    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/{patientId}")
    public ApiResponse<PatientResponse> getPatientById(@PathVariable String patientId) {
        PatientResponse response = patientService.getPatientById(patientId);
        return ApiResponse.success("Patient found", response);
    }

    // Update patient profile — staff can edit any patient,

    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @PutMapping("/{patientId}")
    public ApiResponse<PatientResponse> updatePatient(
            @PathVariable String patientId,
            @Valid @RequestBody PatientUpdateRequest request) {
        PatientResponse response = patientService.updatePatient(patientId, request);
        return ApiResponse.success("Patient updated successfully", response);
    }

    // List all active patients (for patient list page)
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping
    public ApiResponse<List<PatientResponse>> getAllActivePatients() {
        List<PatientResponse> patients = patientService.getAllActivePatients();
        return ApiResponse.success("Patients retrieved", patients);
    }

    // Quick duplicate check while filling the registration form — staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/check-duplicate")
    public ApiResponse<List<PatientResponse>> checkDuplicate(@RequestParam String value) {
        List<PatientResponse> matches = patientService.searchPatients(value);
        return ApiResponse.success("Check completed", matches);
    }

    // Staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/archived")
    public ApiResponse<List<PatientResponse>> getArchivedPatients() {
        return ApiResponse.success("Archived patients retrieved", patientService.getArchivedPatients());
    }

    // Administrative action — staff only
    @PreAuthorize("!hasRole('PATIENT')")
    @PatchMapping("/{patientId}/archive")
    public ApiResponse<PatientResponse> archivePatient(@PathVariable String patientId) {
        return ApiResponse.success("Patient archived", patientService.archivePatient(patientId));
    }

    // Administrative action — staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @PatchMapping("/{patientId}/reactivate")
    public ApiResponse<PatientResponse> reactivatePatient(@PathVariable String patientId) {
        return ApiResponse.success("Patient reactivated", patientService.reactivatePatient(patientId));
    }
}