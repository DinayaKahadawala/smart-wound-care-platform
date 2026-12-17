package com.globecare.smart_wound_care_backend.admin.dto;

import com.globecare.smart_wound_care_backend.admin.entity.InvoiceApprovalRequest;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTOs for Financial Change Approval Requests.
 *
 * User Story:
 * - AAM-04: Branch Manager approvals (Edits, Cancellations, Refunds)
 */
public class ApprovalDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ApprovalCreateRequest {
        @NotNull(message = "Invoice ID is required")
        private Long invoiceId;

        @NotNull(message = "Request type is required")
        private InvoiceApprovalRequest.ApprovalType requestType; // EDIT, CANCELLATION, REFUND

        @NotBlank(message = "Reason is required")
        private String reason;

        private String proposedChangesJson;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ApprovalDecisionRequest {
        @NotNull(message = "Decision (APPROVED/REJECTED) is required")
        private InvoiceApprovalRequest.ApprovalStatus status; // APPROVED or REJECTED

        private String managerComments;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ApprovalResponseDto {
        private Long id;
        private Long invoiceId;
        private String invoiceNumber;
        private String patientName;
        private BigDecimal amount;
        private InvoiceApprovalRequest.ApprovalType requestType;
        private String reason;
        private String proposedChangesJson;
        private Long requestedByStaffId;
        private String requestedByStaffName;
        private LocalDateTime requestedAt;
        private InvoiceApprovalRequest.ApprovalStatus status;
        private Long reviewedByStaffId;
        private String reviewedByStaffName;
        private LocalDateTime reviewedAt;
        private String managerComments;
    }
}
