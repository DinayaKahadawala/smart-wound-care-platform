package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.FollowUpRequest;
import com.globecare.smart_wound_care_backend.patient.dto.FollowUpResponse;
import com.globecare.smart_wound_care_backend.patient.service.FollowUpService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/follow-ups")
public class FollowUpController {

    @Autowired
    private FollowUpService followUpService;

    // Doctor creates a follow-up requirement — staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping
    public ApiResponse<FollowUpResponse> createFollowUp(
            @PathVariable String patientId,
            @RequestBody FollowUpRequest request) {
        FollowUpResponse response = followUpService.createFollowUp(patientId, request);
        return ApiResponse.success("Follow-up created", response);
    }

    // Staff can view any patient's follow-ups; a patient token can only
    // view its own (Patient Portal "Follow-ups" tab + the upcoming-follow-up
    // banner).
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping
    public ApiResponse<List<FollowUpResponse>> getFollowUps(@PathVariable String patientId) {
        List<FollowUpResponse> followUps = followUpService.getFollowUps(patientId);
        return ApiResponse.success("Follow-ups retrieved", followUps);
    }

    // Deleting a follow-up requirement is a staff-only correction.
    @PreAuthorize("!hasRole('PATIENT')")
    @DeleteMapping("/{followUpId}")
    public ApiResponse<String> deleteFollowUp(
            @PathVariable String patientId,
            @PathVariable Long followUpId) {
        followUpService.deleteFollowUp(followUpId);
        return ApiResponse.success("Follow-up deleted", null);
    }
}