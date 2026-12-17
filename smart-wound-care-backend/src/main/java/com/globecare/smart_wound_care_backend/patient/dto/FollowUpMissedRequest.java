package com.globecare.smart_wound_care_backend.patient.dto;

/**
 * AAM-09: Optional reason payload for PATCH /api/follow-ups/{id}/missed.
 * The body itself is optional — an empty/omitted body still marks the
 * follow-up MISSED, it just won't carry a reason for the gap analysis.
 */
public class FollowUpMissedRequest {
    private String reason;

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}