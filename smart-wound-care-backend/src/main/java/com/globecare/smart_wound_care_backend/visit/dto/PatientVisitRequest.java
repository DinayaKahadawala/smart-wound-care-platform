package com.globecare.smart_wound_care_backend.visit.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class PatientVisitRequest {

    @NotNull(message = "Queue entry ID is required")
    private Long queueEntryId;

    @NotBlank(message = "Visit notes are required")
    @Size(
            max = 1000,
            message = "Visit notes cannot exceed 1000 characters"
    )
    private String visitNotes;

    @NotNull(message = "Follow-up requirement is required")
    private Boolean followUpRequired;


    // =====================================================
    // CONSTRUCTORS
    // =====================================================

    public PatientVisitRequest() {
    }

    public PatientVisitRequest(
            Long queueEntryId,
            String visitNotes,
            Boolean followUpRequired
    ) {
        this.queueEntryId = queueEntryId;
        this.visitNotes = visitNotes;
        this.followUpRequired = followUpRequired;
    }


    // =====================================================
    // GETTERS AND SETTERS
    // =====================================================

    public Long getQueueEntryId() {
        return queueEntryId;
    }

    public void setQueueEntryId(Long queueEntryId) {
        this.queueEntryId = queueEntryId;
    }

    public String getVisitNotes() {
        return visitNotes;
    }

    public void setVisitNotes(String visitNotes) {
        this.visitNotes = visitNotes;
    }

    public Boolean getFollowUpRequired() {
        return followUpRequired;
    }

    public void setFollowUpRequired(Boolean followUpRequired) {
        this.followUpRequired = followUpRequired;
    }
}
