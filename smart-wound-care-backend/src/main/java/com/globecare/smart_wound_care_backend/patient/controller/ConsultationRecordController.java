package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ConsultationRecordRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ConsultationRecordResponse;
import com.globecare.smart_wound_care_backend.patient.service.ConsultationRecordService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Clinical consultation notes — staff only. The Patient Portal does not
// (and should not) read these directly.
@PreAuthorize("!hasRole('PATIENT')")
@RestController
@RequestMapping("/api/patients/{patientId}/consultations")
public class ConsultationRecordController {

    @Autowired
    private ConsultationRecordService consultationRecordService;

    @PostMapping
    public ApiResponse<ConsultationRecordResponse> createRecord(
            @PathVariable String patientId,
            @RequestBody ConsultationRecordRequest request) {
        ConsultationRecordResponse response = consultationRecordService.createRecord(patientId, request);
        return ApiResponse.success("Consultation record created", response);
    }

    @GetMapping
    public ApiResponse<List<ConsultationRecordResponse>> getRecords(@PathVariable String patientId) {
        List<ConsultationRecordResponse> records = consultationRecordService.getRecords(patientId);
        return ApiResponse.success("Consultation records retrieved", records);
    }

    @PutMapping("/{recordId}")
    public ApiResponse<ConsultationRecordResponse> updateRecord(
            @PathVariable String patientId,
            @PathVariable Long recordId,
            @RequestBody ConsultationRecordRequest request) {
        ConsultationRecordResponse response = consultationRecordService.updateRecord(recordId, request);
        return ApiResponse.success("Consultation record updated", response);
    }

    @PatchMapping("/{recordId}/archive")
    public ApiResponse<ConsultationRecordResponse> archiveRecord(
            @PathVariable String patientId,
            @PathVariable Long recordId) {
        ConsultationRecordResponse response = consultationRecordService.archiveRecord(recordId);
        return ApiResponse.success("Consultation record archived", response);
    }
}