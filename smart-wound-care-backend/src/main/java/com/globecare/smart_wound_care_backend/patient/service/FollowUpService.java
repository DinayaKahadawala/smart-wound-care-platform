package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.FollowUpRequest;
import com.globecare.smart_wound_care_backend.patient.dto.FollowUpResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ScheduleAppointmentRequest;

import java.util.List;

public interface FollowUpService {
    FollowUpResponse createFollowUp(String patientId, FollowUpRequest request);
    List<FollowUpResponse> getFollowUps(String patientId);
    List<FollowUpResponse> getAllFollowUps();
    FollowUpResponse getById(Long followUpId);
    FollowUpResponse scheduleAppointment(Long followUpId, ScheduleAppointmentRequest request);
    FollowUpResponse markCompleted(Long followUpId);
    // AAM-09: reason is optional — pass null when none was given.
    FollowUpResponse markMissed(Long followUpId, String reason);
    List<FollowUpResponse> getByStatus(String status);
    void deleteFollowUp(Long followUpId);

    // Called by EP03 when a QueueEntry linked to an appointment finishes.
    // No-ops silently if that appointment isn't linked to a follow-up —
    // most appointments aren't.
    void markCompletedByAppointmentId(Long appointmentId);
    void markMissedByAppointmentId(Long appointmentId);
}