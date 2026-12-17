package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.FollowUpMissedRequest;
import com.globecare.smart_wound_care_backend.patient.dto.FollowUpResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ScheduleAppointmentRequest;
import com.globecare.smart_wound_care_backend.patient.service.FollowUpService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Staff-only receptionist/clinical tooling (view/schedule/complete/miss any
// follow-up across every patient) — never called by the Patient Portal,
// which uses /api/patients/{patientId}/follow-ups instead.
@PreAuthorize("!hasRole('PATIENT')")
@RestController
@RequestMapping("/api/follow-ups")
public class FollowUpQueryController {

    @Autowired
    private FollowUpService followUpService;

    // Receptionist: view all follow-up requirements (optionally filter by status)
    @GetMapping("/all")
    public ApiResponse<List<FollowUpResponse>> getAll() {
        return ApiResponse.success("All follow-ups retrieved", followUpService.getAllFollowUps());
    }

    @GetMapping
    public ApiResponse<List<FollowUpResponse>> getByStatus(@RequestParam(defaultValue = "PENDING") String status) {
        List<FollowUpResponse> results = followUpService.getByStatus(status);
        return ApiResponse.success("Follow-ups retrieved", results);
    }

    // Receptionist: view a single follow-up requirement in detail
    @GetMapping("/{id}")
    public ApiResponse<FollowUpResponse> getById(@PathVariable Long id) {
        return ApiResponse.success("Follow-up retrieved", followUpService.getById(id));
    }

    // Receptionist: schedule appointment for a PENDING follow-up

    @PatchMapping("/{id}/schedule")
    public ApiResponse<FollowUpResponse> scheduleAppointment(
            @PathVariable Long id,
            @RequestBody ScheduleAppointmentRequest request) {
        FollowUpResponse response = followUpService.scheduleAppointment(id, request);
        return ApiResponse.success("Appointment scheduled, follow-up marked as SCHEDULED", response);
    }

    // Used EP03/consultation workflow once a scheduled follow-up visit is completed
    @PatchMapping("/{id}/complete")
    public ApiResponse<FollowUpResponse> markCompleted(@PathVariable Long id) {
        return ApiResponse.success("Follow-up marked as completed", followUpService.markCompleted(id));
    }

    @PatchMapping("/{id}/missed")
    public ApiResponse<FollowUpResponse> markMissed(
            @PathVariable Long id,
            @RequestBody(required = false) FollowUpMissedRequest request) {
        String reason = request != null ? request.getReason() : null;
        return ApiResponse.success("Follow-up marked as missed", followUpService.markMissed(id, reason));
    }
}