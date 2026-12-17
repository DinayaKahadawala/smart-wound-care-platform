package com.globecare.smart_wound_care_backend.admin.controller;

import com.globecare.smart_wound_care_backend.admin.dto.BillingDto;
import com.globecare.smart_wound_care_backend.admin.entity.Invoice;
import com.globecare.smart_wound_care_backend.patient.entity.Patient;
import com.globecare.smart_wound_care_backend.admin.entity.TreatmentRecord;
import com.globecare.smart_wound_care_backend.patient.entity.FollowUp;
import com.globecare.smart_wound_care_backend.admin.service.BillingService;
import com.globecare.smart_wound_care_backend.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller for Invoicing, Payment, and Refund management.
 *
 * User Stories:
 * - AAM-03: As a receptionist, I want to generate invoices and record payments
 * - AAM-04: Controlled financial workflows (edits, cancellations, refunds)
 */
@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final BillingService billingService;
    private final com.globecare.smart_wound_care_backend.admin.repository.StaffRepository staffRepository;

    public BillingController(
            BillingService billingService,
            com.globecare.smart_wound_care_backend.admin.repository.StaffRepository staffRepository
    ) {
        this.billingService = billingService;
        this.staffRepository = staffRepository;
    }

    /**
     * AAM-03: Generate a new patient invoice with item calculations.
     */
    @PostMapping("/invoices")
    public ResponseEntity<ApiResponse<BillingDto.InvoiceResponseDto>> createInvoice(
            @Valid @RequestBody BillingDto.InvoiceCreateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Long staffId = 1L;
        String staffName = "Receptionist";
        if (userDetails != null) {
            staffName = userDetails.getUsername();
            var staffOpt = staffRepository.findByUsername(userDetails.getUsername());
            if (staffOpt.isPresent()) {
                staffId = staffOpt.get().getId();
                staffName = staffOpt.get().getFullName() != null ? staffOpt.get().getFullName() : staffOpt.get().getUsername();
            }
        }
        BillingDto.InvoiceResponseDto invoice = billingService.createInvoice(request, staffId, staffName);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Invoice generated successfully", invoice));
    }

    /**
     * AAM-03: Retrieve registered patients for invoice generation selection.
     */
    @GetMapping("/patients")
    public ResponseEntity<ApiResponse<List<Patient>>> getPatientsForBilling() {
        List<Patient> patients = billingService.getPatientsForBilling();
        return ResponseEntity.ok(ApiResponse.success("Patients retrieved for billing", patients));
    }

    /**
     * AAM-03: Retrieve clinical doctors for invoice assignment.
     */
    @GetMapping("/doctors")
    public ResponseEntity<ApiResponse<List<com.globecare.smart_wound_care_backend.admin.dto.StaffDto.StaffResponseDto>>> getDoctorsForBilling() {
        List<com.globecare.smart_wound_care_backend.admin.dto.StaffDto.StaffResponseDto> doctors = billingService.getDoctorsForBilling();
        return ResponseEntity.ok(ApiResponse.success("Doctors retrieved for billing", doctors));
    }

    /**
     * AAM-03: Retrieve treatment/clinical visit records for billing linkage.
     */
    @GetMapping("/treatments")
    public ResponseEntity<ApiResponse<List<TreatmentRecord>>> getTreatmentsForBilling(
            @RequestParam(required = false) String patientId
    ) {
        List<TreatmentRecord> treatments = billingService.getTreatmentsForBilling(patientId);
        return ResponseEntity.ok(ApiResponse.success("Treatments retrieved for billing", treatments));
    }

    // Logging a new billable treatment record moved to its own
    // DOCTOR-only endpoint — see clinical.controller.TreatmentRecordController
    // (POST /api/treatment-records). Deciding the wound type, treatment
    // type and clinical outcome is a clinical judgment call, not something
    // Receptionist/Administrator/Branch Manager (the roles allowed under
    // /api/billing/**) should be the ones entering. This controller keeps
    // only the read-only getTreatmentsForBilling() above, for selecting an
    // already-logged treatment when building an invoice.

    /**
     * AAM-03: Retrieve care continuity follow-ups for billing linkage.
     */
    @GetMapping("/follow-ups")
    public ResponseEntity<ApiResponse<List<FollowUp>>> getFollowUpsForBilling(
            @RequestParam(required = false) String patientId
    ) {
        List<FollowUp> followUps = billingService.getFollowUpsForBilling(patientId);
        return ResponseEntity.ok(ApiResponse.success("Follow-ups retrieved for billing", followUps));
    }

    /**
     * Get all invoices (optional filter by status: ISSUED, PAID, PARTIALLY_PAID, etc.).
     */
    @GetMapping("/invoices")
    public ResponseEntity<ApiResponse<List<BillingDto.InvoiceResponseDto>>> getAllInvoices(
            @RequestParam(required = false) Invoice.InvoiceStatus status
    ) {
        List<BillingDto.InvoiceResponseDto> list = billingService.getAllInvoices(status);
        return ResponseEntity.ok(ApiResponse.success("Invoices retrieved", list));
    }

    /**
     * Get invoice details by ID.
     */
    @GetMapping("/invoices/{id}")
    public ResponseEntity<ApiResponse<BillingDto.InvoiceResponseDto>> getInvoiceById(@PathVariable Long id) {
        BillingDto.InvoiceResponseDto invoice = billingService.getInvoiceById(id);
        return ResponseEntity.ok(ApiResponse.success("Invoice retrieved", invoice));
    }

    /**
     * AAM-03: Record a payment against an invoice.
     */
    @PostMapping("/invoices/{id}/payments")
    public ResponseEntity<ApiResponse<BillingDto.PaymentResponseDto>> recordPayment(
            @PathVariable Long id,
            @Valid @RequestBody BillingDto.PaymentRecordRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Long staffId = 1L;
        String staffName = "Receptionist";
        if (userDetails != null) {
            staffName = userDetails.getUsername();
            var staffOpt = staffRepository.findByUsername(userDetails.getUsername());
            if (staffOpt.isPresent()) {
                staffId = staffOpt.get().getId();
                staffName = staffOpt.get().getFullName() != null ? staffOpt.get().getFullName() : staffOpt.get().getUsername();
            }
        }
        BillingDto.PaymentResponseDto payment = billingService.recordPayment(id, request, staffId, staffName);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Payment recorded successfully", payment));
    }

    /**
     * Epic 4: Edit a recorded payment when permitted.
     */
    @PutMapping("/payments/{paymentId}")
    public ResponseEntity<ApiResponse<BillingDto.PaymentResponseDto>> editPayment(
            @PathVariable Long paymentId,
            @Valid @RequestBody BillingDto.PaymentEditRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Long staffId = 1L;
        String staffName = "Staff";
        if (userDetails != null) {
            staffName = userDetails.getUsername();
            var staffOpt = staffRepository.findByUsername(userDetails.getUsername());
            if (staffOpt.isPresent()) {
                staffId = staffOpt.get().getId();
                staffName = staffOpt.get().getFullName() != null ? staffOpt.get().getFullName() : staffOpt.get().getUsername();
            }
        }
        BillingDto.PaymentResponseDto updated = billingService.editPayment(paymentId, request, staffId, staffName);
        return ResponseEntity.ok(ApiResponse.success("Payment updated successfully", updated));
    }

    /**
     * Get all payments recorded for an invoice.
     */
    @GetMapping("/invoices/{id}/payments")
    public ResponseEntity<ApiResponse<List<BillingDto.PaymentResponseDto>>> getPaymentsByInvoice(@PathVariable Long id) {
        List<BillingDto.PaymentResponseDto> payments = billingService.getPaymentsByInvoiceId(id);
        return ResponseEntity.ok(ApiResponse.success("Payments retrieved", payments));
    }

    /**
     * Epic 4: Retrieve refunds recorded for an invoice.
     */
    @GetMapping("/invoices/{id}/refunds")
    public ResponseEntity<ApiResponse<List<BillingDto.RefundResponseDto>>> getRefundsByInvoice(@PathVariable Long id) {
        List<BillingDto.RefundResponseDto> refunds = billingService.getRefundsByInvoiceId(id);
        return ResponseEntity.ok(ApiResponse.success("Invoice refunds retrieved", refunds));
    }

    /**
     * Epic 4: Retrieve all refunds across the system.
     */
    @GetMapping("/refunds")
    public ResponseEntity<ApiResponse<List<BillingDto.RefundResponseDto>>> getAllRefunds() {
        List<BillingDto.RefundResponseDto> refunds = billingService.getAllRefunds();
        return ResponseEntity.ok(ApiResponse.success("All refunds retrieved", refunds));
    }

    /**
     * Epic 4: Process direct manager refund on an invoice.
     */
    @PostMapping("/invoices/{id}/refunds")
    @PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN', 'ADMINISTRATOR')")
    public ResponseEntity<ApiResponse<BillingDto.RefundResponseDto>> processDirectRefund(
            @PathVariable Long id,
            @Valid @RequestBody BillingDto.RefundRequestDto request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Long staffId = 1L;
        String staffName = "Branch Manager";
        if (userDetails != null) {
            staffName = userDetails.getUsername();
            var staffOpt = staffRepository.findByUsername(userDetails.getUsername());
            if (staffOpt.isPresent()) {
                staffId = staffOpt.get().getId();
                staffName = staffOpt.get().getFullName() != null ? staffOpt.get().getFullName() : staffOpt.get().getUsername();
            }
        }
        BillingDto.RefundResponseDto refund = billingService.processRefund(id, request, staffId, staffName, null);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Refund processed successfully", refund));
    }

    /**
     * AAM-04: Get financial audit trail for an invoice.
     */
    @GetMapping("/invoices/{id}/audit")
    public ResponseEntity<ApiResponse<List<BillingDto.AuditLogResponseDto>>> getAuditLogsByInvoice(@PathVariable Long id) {
        List<BillingDto.AuditLogResponseDto> auditLogs = billingService.getAuditLogsByInvoiceId(id);
        return ResponseEntity.ok(ApiResponse.success("Invoice financial audit trail retrieved", auditLogs));
    }

    /**
     * AAM-04: Get system-wide financial audit trail (Branch Manager & Admin).
     */
    @GetMapping("/audit")
    public ResponseEntity<ApiResponse<List<BillingDto.AuditLogResponseDto>>> getAllAuditLogs() {
        List<BillingDto.AuditLogResponseDto> auditLogs = billingService.getAllAuditLogs();
        return ResponseEntity.ok(ApiResponse.success("Financial audit logs retrieved", auditLogs));
    }
}