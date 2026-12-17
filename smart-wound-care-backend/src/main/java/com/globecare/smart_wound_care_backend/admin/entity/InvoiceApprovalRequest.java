package com.globecare.smart_wound_care_backend.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Audit trail and approval workflow for financial changes.
 *
 * User Story:
 * - AAM-04: Approve invoice edits, cancellations, and refunds
 */
@Entity
@Table(name = "invoice_approval_requests")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceApprovalRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long invoiceId;

    @Column(nullable = false, length = 30)
    private String invoiceNumber;

    @Column(nullable = false, length = 100)
    private String patientName;

    @Column(precision = 10, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApprovalType requestType; // EDIT, CANCELLATION, REFUND

    @Column(nullable = false, length = 500)
    private String reason;

    @Column(columnDefinition = "TEXT")
    private String proposedChangesJson;

    private Long requestedByStaffId;

    @Column(nullable = false, length = 100)
    private String requestedByStaffName;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime requestedAt = LocalDateTime.now();

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApprovalStatus status = ApprovalStatus.PENDING; // PENDING, APPROVED, REJECTED

    private Long reviewedByStaffId;

    @Column(length = 100)
    private String reviewedByStaffName;

    private LocalDateTime reviewedAt;

    @Column(length = 500)
    private String managerComments;

    public enum ApprovalType {
        EDIT,
        CANCELLATION,
        REFUND,
        APPROVAL
    }

    public enum ApprovalStatus {
        PENDING,
        APPROVED,
        REJECTED
    }
}
