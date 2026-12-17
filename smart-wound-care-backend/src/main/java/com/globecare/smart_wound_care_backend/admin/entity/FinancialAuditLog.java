package com.globecare.smart_wound_care_backend.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Audit trail entity recording all financial and billing modifications.
 *
 * User Stories:
 * - AAM-03: Invoicing and payment auditability
 * - AAM-04: Auditable financial changes (Edits, Cancellations, Refunds, Approvals)
 */
@Entity
@Table(name = "financial_audit_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FinancialAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String action; // INVOICE_CREATED, PAYMENT_RECORDED, APPROVAL_REQUESTED, APPROVAL_APPROVED, APPROVAL_REJECTED, INVOICE_CANCELLED, INVOICE_REFUNDED, INVOICE_EDITED

    @Column(nullable = false)
    private Long invoiceId;

    @Column(nullable = false, length = 30)
    private String invoiceNumber;

    private Long staffId;

    @Column(nullable = false, length = 100)
    private String staffName;

    @Column(length = 50)
    private String staffRole;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime timestamp = LocalDateTime.now();

    @Column(length = 500)
    private String previousValue;

    @Column(length = 500)
    private String newValue;

    @Column(length = 30)
    private String approvalStatus; // PENDING, APPROVED, REJECTED, NOT_APPLICABLE

    @Column(length = 500)
    private String notes;
}
