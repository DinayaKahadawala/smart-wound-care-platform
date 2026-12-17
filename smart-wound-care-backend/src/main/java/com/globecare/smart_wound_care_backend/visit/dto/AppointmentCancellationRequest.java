package com.globecare.smart_wound_care_backend.visit.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request DTO used when cancelling an existing appointment.
 *
 * The appointment is not deleted from the database.
 * Instead, its status is changed to CANCELLED and the
 * cancellation reason is recorded for history and auditing.
 */
public class AppointmentCancellationRequest {

    /**
     * Reason why the appointment is being cancelled.
     */
    @NotBlank(message = "Cancellation reason is required")
    @Size(
            max = 500,
            message = "Cancellation reason cannot exceed 500 characters"
    )
    private String cancellationReason;


    /**
     * Default constructor required for JSON deserialization.
     */
    public AppointmentCancellationRequest() {
    }


    /**
     * Constructor useful when creating the request manually.
     */
    public AppointmentCancellationRequest(
            String cancellationReason
    ) {
        this.cancellationReason =
                cancellationReason;
    }


    public String getCancellationReason() {
        return cancellationReason;
    }


    public void setCancellationReason(
            String cancellationReason
    ) {
        this.cancellationReason =
                cancellationReason;
    }
}
