package com.globecare.smart_wound_care_backend.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Payment record against a patient invoice.
 *
 * User Story:
 * - AAM-03: Record patient payments
 */
@Entity
@Table(name = "payments")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long invoiceId;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentMethod paymentMethod;

    @Builder.Default
    @Column(nullable = false)
    private LocalDateTime paymentDate = LocalDateTime.now();

    @Column(length = 100)
    private String transactionReference;

    private Long recordedByStaffId;

    @Column(length = 100)
    private String recordedByStaffName;

    @Column(length = 255)
    private String notes;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentStatus status = PaymentStatus.COMPLETED;

    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    public enum PaymentStatus {
        COMPLETED,
        EDITED,
        PARTIALLY_REFUNDED,
        REFUNDED,
        VOID
    }

    public enum PaymentMethod {
        CASH,
        CREDIT_CARD,
        DEBIT_CARD,
        ONLINE_TRANSFER,
        INSURANCE
    }
}
