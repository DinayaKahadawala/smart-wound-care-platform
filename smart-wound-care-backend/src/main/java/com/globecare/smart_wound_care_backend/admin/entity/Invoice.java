package com.globecare.smart_wound_care_backend.admin.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Invoice entity representing patient billing.
 *
 * User Stories:
 * - AAM-03: Generate invoices & calculate totals
 * - AAM-04: Support invoice edits, cancellations, and refunds
 */
@Entity
@Table(name = "invoices")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String invoiceNumber;

    @Column(nullable = false, length = 20)
    private String patientId;

    @Column(nullable = false, length = 100)
    private String patientName;

    @Column(length = 20)
    private String patientContact;

    private Long doctorId;

    @Column(length = 100)
    private String doctorName;

    private Long visitId;

    private Long appointmentId;

    private Long followUpId;

    @Column(length = 255)
    private String serviceReference;

    @Column(length = 100)
    private String treatmentType;

    @Builder.Default
    @Column(nullable = false)
    private LocalDate issueDate = LocalDate.now();

    private LocalDate dueDate;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal tax = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal discount = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amountPaid = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal balanceDue = BigDecimal.ZERO;

    @Builder.Default
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalRefunded = BigDecimal.ZERO;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private InvoiceStatus status = InvoiceStatus.ISSUED;

    @Column(length = 255)
    private String notes;

    private Long createdByStaffId;

    @Column(length = 100)
    private String createdByStaffName;

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<InvoiceItem> items = new ArrayList<>();

    @Builder.Default
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    public enum InvoiceStatus {
        PENDING_APPROVAL,
        ISSUED,
        PARTIALLY_PAID,
        PAID,
        EDIT_REQUESTED,
        CANCELLATION_REQUESTED,
        REFUND_REQUESTED,
        CANCELLED,
        REFUNDED
    }

    public void addItem(InvoiceItem item) {
        items.add(item);
        item.setInvoice(this);
    }

    public void removeItem(InvoiceItem item) {
        items.remove(item);
        item.setInvoice(null);
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}