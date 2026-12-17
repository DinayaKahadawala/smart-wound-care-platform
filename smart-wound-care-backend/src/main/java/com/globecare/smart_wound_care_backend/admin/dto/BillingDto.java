package com.globecare.smart_wound_care_backend.admin.dto;

import com.globecare.smart_wound_care_backend.admin.entity.Invoice;
import com.globecare.smart_wound_care_backend.admin.entity.Payment;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTOs for Patient Billing, Invoicing, and Payments.
 *
 * User Story:
 * - AAM-03: Invoicing and Payment Recording
 */
public class BillingDto {

    /**
     * AAM-03: Request to log a billable clinical treatment so it shows up
     * in the "select a treatment" list when creating an invoice, and is
     * counted in the Analytics Dashboard's treatment/doctor-workload
     * figures. See BillingService.createTreatmentRecord().
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TreatmentRecordCreateRequest {
        @NotNull(message = "Patient ID is required")
        private String patientId;

        private Long doctorId;

        // Fallback display name if doctorId doesn't resolve to a known
        // staff record; normally doctorId alone is enough.
        private String doctorName;

        @NotNull(message = "Wound type is required")
        private String woundType;

        @NotNull(message = "Treatment type is required")
        private String treatmentType;

        // Defaults to today in the service if left blank.
        private LocalDate treatmentDate;

        private Integer durationMinutes;

        private BigDecimal cost;

        private String outcomeStatus;

        private String clinicalNotes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InvoiceItemRequest {
        @NotNull(message = "Item description cannot be empty")
        private String description;

        @NotNull(message = "Quantity is required")
        @Positive(message = "Quantity must be greater than 0")
        private Integer quantity;

        @NotNull(message = "Unit price is required")
        @Positive(message = "Unit price must be positive")
        private BigDecimal unitPrice;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InvoiceCreateRequest {
        @NotNull(message = "Patient ID is required")
        private String patientId;

        private String patientName;
        private String patientContact;
        private Long doctorId;
        private String doctorName;
        private Long visitId;
        private Long appointmentId;
        private Long followUpId;
        private String serviceReference;
        private String treatmentType;

        private LocalDate issueDate;
        private LocalDate dueDate;

        private BigDecimal discount;
        private BigDecimal taxRate; // Optional percentage, e.g. 5.0 for 5%

        private String notes;

        private Boolean recordInitialPayment;
        private BigDecimal initialPaymentAmount;
        private Payment.PaymentMethod paymentMethod;
        private String transactionReference;
        private String paymentNotes;

        private Boolean submitApprovalRequest;
        private String approvalReason;

        @NotEmpty(message = "At least one invoice item is required")
        private List<InvoiceItemRequest> items;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InvoiceItemResponse {
        private Long id;
        private String description;
        private Integer quantity;
        private BigDecimal unitPrice;
        private BigDecimal totalPrice;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InvoiceResponseDto {
        private Long id;
        private String invoiceNumber;
        private String patientId;
        private String patientName;
        private String patientContact;
        private Long doctorId;
        private String doctorName;
        private Long visitId;
        private Long appointmentId;
        private Long followUpId;
        private String serviceReference;
        private String treatmentType;
        private LocalDate issueDate;
        private LocalDate dueDate;
        private BigDecimal subtotal;
        private BigDecimal tax;
        private BigDecimal discount;
        private BigDecimal totalAmount;
        private BigDecimal amountPaid;
        private BigDecimal balanceDue;
        private BigDecimal totalRefunded;
        private String paymentStatus;
        private Invoice.InvoiceStatus status;
        private String notes;
        private Long createdByStaffId;
        private String createdByStaffName;
        private Long paymentId;
        private PaymentResponseDto payment;
        private Long approvalRequestId;
        private String approvalStatus;
        private List<InvoiceItemResponse> items;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentRecordRequest {
        @NotNull(message = "Payment amount is required")
        @Positive(message = "Payment amount must be greater than zero")
        private BigDecimal amount;

        @NotNull(message = "Payment method is required")
        private Payment.PaymentMethod paymentMethod;

        private String transactionReference;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentEditRequest {
        @NotNull(message = "Payment amount is required")
        @Positive(message = "Payment amount must be greater than zero")
        private BigDecimal amount;

        private Payment.PaymentMethod paymentMethod;
        private String transactionReference;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PaymentResponseDto {
        private Long id;
        private Long invoiceId;
        private BigDecimal amount;
        private Payment.PaymentMethod paymentMethod;
        private Payment.PaymentStatus status;
        private LocalDateTime paymentDate;
        private String transactionReference;
        private Long recordedByStaffId;
        private String recordedByStaffName;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RefundRequestDto {
        @NotNull(message = "Invoice ID is required")
        private Long invoiceId;

        private Long paymentId;

        @NotNull(message = "Refund amount is required")
        @Positive(message = "Refund amount must be greater than zero")
        private BigDecimal amount;

        @NotNull(message = "Refund reason is required")
        private String reason;

        private Payment.PaymentMethod refundMethod;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RefundResponseDto {
        private Long id;
        private String refundNumber;
        private Long invoiceId;
        private Long paymentId;
        private BigDecimal amount;
        private String reason;
        private Payment.PaymentMethod refundMethod;
        private com.globecare.smart_wound_care_backend.admin.entity.Refund.RefundStatus status;
        private Long processedByStaffId;
        private String processedByStaffName;
        private LocalDateTime refundDate;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AuditLogResponseDto {
        private Long id;
        private String action;
        private Long invoiceId;
        private String invoiceNumber;
        private Long staffId;
        private String staffName;
        private String staffRole;
        private LocalDateTime timestamp;
        private String previousValue;
        private String newValue;
        private String approvalStatus;
        private String notes;
    }
}