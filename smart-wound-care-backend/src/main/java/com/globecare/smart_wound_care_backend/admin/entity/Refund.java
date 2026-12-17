package com.globecare.smart_wound_care_backend.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Refund entity representing customer refunds associated with an invoice and payment.
 *
 * User Stories:
 * - AAM-03: Accurate financial tracking
 * - AAM-04: Controlled, manager-approved refunds
 */
@Entity
@Table(name = "refunds")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Refund {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String refundNumber;

    @Column(nullable = false)
    private Long invoiceId;

    private Long paymentId;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 500)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Payment.PaymentMethod refundMethod;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RefundStatus status = RefundStatus.COMPLETED;

    private Long processedByStaffId;

    @Column(length = 100)
    private String processedByStaffName;

    private Long approvalRequestId;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime refundDate = LocalDateTime.now();

    @Column(length = 255)
    private String notes;

    @Builder.Default
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public enum RefundStatus {
        PENDING,
        COMPLETED,
        REJECTED
    }
}
