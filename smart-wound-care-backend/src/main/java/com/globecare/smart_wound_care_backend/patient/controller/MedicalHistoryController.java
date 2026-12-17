package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistoryRequest;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistoryResponse;
import com.globecare.smart_wound_care_backend.patient.service.MedicalHistoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/medical-history")
public class MedicalHistoryController {

    @Autowired
    private MedicalHistoryService medicalHistoryService;

    // PL-04: Record medical history — a clinical action, staff only (never
    // recorded by the patient themselves).
    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping
    public ApiResponse<MedicalHistoryResponse> addRecord(
            @PathVariable String patientId,
            @RequestBody MedicalHistoryRequest request) {
        MedicalHistoryResponse response = medicalHistoryService.addRecord(patientId, request);
        return ApiResponse.success("Medical history recorded", response);
    }

    // PL-05: View historical records — staff can view any patient; a
    // patient token can only view its own history (Patient Portal).
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping
    public ApiResponse<List<MedicalHistoryResponse>> getHistory(@PathVariable String patientId) {
        List<MedicalHistoryResponse> history = medicalHistoryService.getHistory(patientId);
        return ApiResponse.success("Medical history retrieved", history);
    }

    // Get latest/current record — same ownership rule as getHistory.
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/latest")
    public ApiResponse<MedicalHistoryResponse> getLatest(@PathVariable String patientId) {
        MedicalHistoryResponse response = medicalHistoryService.getLatest(patientId);
        return ApiResponse.success("Latest medical history retrieved", response);
    }

    // Deleting a medical history entry is a staff-only correction, not
    // something a patient can do to their own chart.
    @PreAuthorize("!hasRole('PATIENT')")
    @DeleteMapping("/{recordId}")
    public ApiResponse<String> deleteRecord(
            @PathVariable String patientId,
            @PathVariable Long recordId) {
        medicalHistoryService.deleteRecord(recordId);
        return ApiResponse.success("Medical history entry deleted", null);
    }
}