package com.globecare.smart_wound_care_backend.admin.service;

import com.globecare.smart_wound_care_backend.admin.dto.BillingDto;
import com.globecare.smart_wound_care_backend.admin.entity.*;
import com.globecare.smart_wound_care_backend.admin.repository.*;
import com.globecare.smart_wound_care_backend.admin.dto.StaffDto;
import com.globecare.smart_wound_care_backend.common.exception.ResourceNotFoundException;
import com.globecare.smart_wound_care_backend.patient.entity.Patient;
import com.globecare.smart_wound_care_backend.patient.entity.FollowUp;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import com.globecare.smart_wound_care_backend.patient.repository.FollowUpRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service for patient invoicing, item calculations, payment tracking, payment editing, and refund processing.
 *
 * User Stories:
 * - AAM-03: Generate invoices & record payments accurately
 * - AAM-04: Auditing financial changes & manager approvals
 */
@Service
public class BillingService {

    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final PatientRepository patientRepository;
    private final FinancialAuditLogRepository auditLogRepository;
    private final StaffRepository staffRepository;
    private final TreatmentRecordRepository treatmentRecordRepository;
    private final RefundRepository refundRepository;
    private final FollowUpRepository followUpRepository;
    private final InvoiceApprovalRequestRepository approvalRequestRepository;

    public BillingService(
            InvoiceRepository invoiceRepository,
            PaymentRepository paymentRepository,
            PatientRepository patientRepository,
            FinancialAuditLogRepository auditLogRepository,
            StaffRepository staffRepository,
            TreatmentRecordRepository treatmentRecordRepository,
            RefundRepository refundRepository,
            FollowUpRepository followUpRepository,
            InvoiceApprovalRequestRepository approvalRequestRepository
    ) {
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.patientRepository = patientRepository;
        this.auditLogRepository = auditLogRepository;
        this.staffRepository = staffRepository;
        this.treatmentRecordRepository = treatmentRecordRepository;
        this.refundRepository = refundRepository;
        this.followUpRepository = followUpRepository;
        this.approvalRequestRepository = approvalRequestRepository;
    }

    /**
     * AAM-03: Retrieve all patients for invoice billing selector.
     */
    @Transactional(readOnly = true)
    public List<Patient> getPatientsForBilling() {
        return patientRepository.findAll();
    }

    /**
     * AAM-03: Retrieve all active doctors for invoice billing selector.
     */
    @Transactional(readOnly = true)
    public List<StaffDto.StaffResponseDto> getDoctorsForBilling() {
        return staffRepository.findByRoleAndActive(Role.DOCTOR, true).stream()
                .map(s -> StaffDto.StaffResponseDto.builder()
                        .id(s.getId())
                        .username(s.getUsername())
                        .fullName(s.getFullName())
                        .email(s.getEmail())
                        .phone(s.getPhone())
                        .role(s.getRole())
                        .active(s.isActive())
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * AAM-03: Retrieve treatment/clinical visit records for billing linkage.
     */
    @Transactional(readOnly = true)
    public List<TreatmentRecord> getTreatmentsForBilling(String patientId) {
        if (patientId != null) {
            return treatmentRecordRepository.findByPatientId(patientId);
        }
        return treatmentRecordRepository.findAll();
    }

    /**
     * AAM-03: Log a billable clinical treatment (type, duration, cost,
     * outcome) so it can be picked from getTreatmentsForBilling() when
     * creating an invoice, and so it's counted in the Analytics Dashboard's
     * treatment/doctor-workload metrics.
     *
     * This is a deliberately additive, standalone method: nothing else in
     * the clinical workflow (wound assessments, nurse validation, treatment
     * notes) is changed to call it, so it carries no risk of altering any
     * existing, already-working behavior. It simply gives staff a way to
     * record the treatment record this page's own "select a treatment"
     * dropdown was already expecting to find, which previously had no
     * create path anywhere in the system.
     */
    @Transactional
    public TreatmentRecord createTreatmentRecord(BillingDto.TreatmentRecordCreateRequest request) {
        Patient patient = patientRepository.findById(request.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + request.getPatientId()));

        String doctorName = request.getDoctorName();
        if (request.getDoctorId() != null) {
            doctorName = staffRepository.findById(request.getDoctorId())
                    .map(Staff::getFullName)
                    .orElse(doctorName);
        }

        TreatmentRecord record = TreatmentRecord.builder()
                .patientId(patient.getPatientId())
                .patientName(patient.getFirstName() + " " + patient.getLastName())
                .doctorId(request.getDoctorId())
                .doctorName(doctorName != null ? doctorName : "Unknown")
                .woundType(request.getWoundType())
                .treatmentType(request.getTreatmentType())
                .treatmentDate(request.getTreatmentDate() != null ? request.getTreatmentDate() : LocalDate.now())
                .durationMinutes(request.getDurationMinutes())
                .cost(request.getCost() != null ? request.getCost() : BigDecimal.ZERO)
                .outcomeStatus(request.getOutcomeStatus())
                .clinicalNotes(request.getClinicalNotes())
                .build();

        return treatmentRecordRepository.save(record);
    }

    /**
     * AAM-03: Retrieve care continuity follow-up records for billing linkage.
     */
    @Transactional(readOnly = true)
    public List<FollowUp> getFollowUpsForBilling(String patientId) {
        if (patientId != null) {
            return followUpRepository.findByPatientId(patientId);
        }
        return followUpRepository.findAll();
    }

    /**
     * AAM-03: Generate a new invoice with line item calculations.
     */
    @Transactional
    public BillingDto.InvoiceResponseDto createInvoice(BillingDto.InvoiceCreateRequest request, Long staffId, String staffName) {
        // Link to existing Patient if patientId is provided
        String patientName = request.getPatientName();
        String patientContact = request.getPatientContact();

        if (request.getPatientId() != null) {
            var patientOpt = patientRepository.findById(request.getPatientId());
            if (patientOpt.isPresent()) {
                var patient = patientOpt.get();
                if (patientName == null || patientName.isBlank()) {
                    patientName = patient.getFirstName() + " " + patient.getLastName();
                }
                if (patientContact == null || patientContact.isBlank()) {
                    patientContact = patient.getContactNumber();
                }
            } else {
                throw new ResourceNotFoundException("Patient", "id", request.getPatientId());
            }
        }

        // Generate unique invoice number: INV-YEAR-XXXXX
        String invoiceNumber = "INV-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();

        BigDecimal subtotal = BigDecimal.ZERO;
        List<InvoiceItem> items = new ArrayList<>();

        if (request.getItems() != null && !request.getItems().isEmpty()) {
            for (BillingDto.InvoiceItemRequest itemReq : request.getItems()) {
                if (itemReq.getUnitPrice().compareTo(BigDecimal.ZERO) < 0) {
                    throw new IllegalArgumentException("Item unit price cannot be negative: " + itemReq.getUnitPrice());
                }
                if (itemReq.getQuantity() <= 0) {
                    throw new IllegalArgumentException("Item quantity must be greater than zero: " + itemReq.getQuantity());
                }
                BigDecimal total = itemReq.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity()));
                subtotal = subtotal.add(total);

                InvoiceItem item = InvoiceItem.builder()
                        .description(itemReq.getDescription().trim())
                        .quantity(itemReq.getQuantity())
                        .unitPrice(itemReq.getUnitPrice())
                        .totalPrice(total)
                        .build();
                items.add(item);
            }
        } else {
            throw new IllegalArgumentException("At least one invoice item is required");
        }

        BigDecimal discount = request.getDiscount() != null ? request.getDiscount() : BigDecimal.ZERO;
        if (discount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Discount cannot be negative: " + discount);
        }
        if (discount.compareTo(subtotal) > 0) {
            throw new IllegalArgumentException("Discount (" + discount + ") cannot exceed subtotal (" + subtotal + ")");
        }

        BigDecimal taxableAmount = subtotal.subtract(discount);

        BigDecimal taxRate = request.getTaxRate() != null ? request.getTaxRate() : BigDecimal.ZERO;
        if (taxRate.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Tax rate cannot be negative: " + taxRate);
        }
        BigDecimal tax = taxableAmount.multiply(taxRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        BigDecimal totalAmount = taxableAmount.add(tax);

        Invoice invoice = Invoice.builder()
                .invoiceNumber(invoiceNumber)
                .patientId(request.getPatientId())
                .patientName(patientName != null ? patientName : "Patient #" + request.getPatientId())
                .patientContact(patientContact)
                .doctorId(request.getDoctorId())
                .doctorName(request.getDoctorName() != null ? request.getDoctorName() : "Attending Doctor")
                .visitId(request.getVisitId())
                .appointmentId(request.getAppointmentId())
                .followUpId(request.getFollowUpId())
                .serviceReference(request.getServiceReference())
                .treatmentType(request.getTreatmentType() != null ? request.getTreatmentType() : "Wound Dressing & Care")
                .issueDate(request.getIssueDate() != null ? request.getIssueDate() : LocalDate.now())
                .dueDate(request.getDueDate() != null ? request.getDueDate() : LocalDate.now().plusDays(14))
                .subtotal(subtotal)
                .discount(discount)
                .tax(tax)
                .totalAmount(totalAmount)
                .amountPaid(BigDecimal.ZERO)
                .balanceDue(totalAmount)
                .totalRefunded(BigDecimal.ZERO)
                .status(Invoice.InvoiceStatus.ISSUED)
                .notes(request.getNotes())
                .createdByStaffId(staffId)
                .createdByStaffName(staffName)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        for (InvoiceItem item : items) {
            invoice.addItem(item);
        }

        Invoice saved = invoiceRepository.save(invoice);

        // AAM-04: Record audit log for invoice creation
        auditLogRepository.save(FinancialAuditLog.builder()
                .action("INVOICE_CREATED")
                .invoiceId(saved.getId())
                .invoiceNumber(saved.getInvoiceNumber())
                .staffId(staffId)
                .staffName(staffName)
                .staffRole("RECEPTIONIST")
                .timestamp(LocalDateTime.now())
                .previousValue(null)
                .newValue("totalAmount=" + totalAmount + ", subtotal=" + subtotal + ", items=" + items.size() + ", status=ISSUED")
                .approvalStatus("NOT_APPLICABLE")
                .notes("Invoice generated for patient: " + saved.getPatientName())
                .build());

        Payment savedPayment = null;
        // 1. Record Initial Payment if requested
        BigDecimal payAmount = request.getInitialPaymentAmount();
        if (payAmount == null && Boolean.TRUE.equals(request.getRecordInitialPayment())) {
            payAmount = saved.getTotalAmount();
        }

        if (payAmount != null && payAmount.compareTo(BigDecimal.ZERO) > 0) {
            Payment.PaymentMethod pMethod = request.getPaymentMethod() != null ? request.getPaymentMethod() : Payment.PaymentMethod.CASH;
            String txnRef = (request.getTransactionReference() != null && !request.getTransactionReference().isBlank())
                    ? request.getTransactionReference().trim()
                    : "TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            String pNotes = (request.getPaymentNotes() != null && !request.getPaymentNotes().isBlank())
                    ? request.getPaymentNotes().trim()
                    : "Initial payment recorded upon invoice generation";

            Payment paymentEntity = Payment.builder()
                    .invoiceId(saved.getId())
                    .amount(payAmount)
                    .paymentMethod(pMethod)
                    .paymentDate(LocalDateTime.now())
                    .transactionReference(txnRef)
                    .recordedByStaffId(staffId)
                    .recordedByStaffName(staffName)
                    .notes(pNotes)
                    .status(Payment.PaymentStatus.COMPLETED)
                    .updatedAt(LocalDateTime.now())
                    .build();

            savedPayment = paymentRepository.save(paymentEntity);

            saved.setAmountPaid(payAmount);
            saved.setBalanceDue(saved.getTotalAmount().subtract(payAmount).max(BigDecimal.ZERO));
            if (saved.getBalanceDue().compareTo(BigDecimal.ZERO) == 0) {
                saved.setStatus(Invoice.InvoiceStatus.PAID);
            } else {
                saved.setStatus(Invoice.InvoiceStatus.PARTIALLY_PAID);
            }
            saved = invoiceRepository.save(saved);

            auditLogRepository.save(FinancialAuditLog.builder()
                    .action("PAYMENT_RECORDED")
                    .invoiceId(saved.getId())
                    .invoiceNumber(saved.getInvoiceNumber())
                    .staffId(staffId)
                    .staffName(staffName)
                    .staffRole("RECEPTIONIST")
                    .timestamp(LocalDateTime.now())
                    .previousValue("amountPaid=0.00, balanceDue=" + saved.getTotalAmount())
                    .newValue("amountPaid=" + saved.getAmountPaid() + ", balanceDue=" + saved.getBalanceDue() + ", method=" + pMethod + ", txn=" + txnRef)
                    .approvalStatus("NOT_APPLICABLE")
                    .notes("Initial settlement recorded upon invoice generation")
                    .build());
        }

        InvoiceApprovalRequest savedApproval = null;
        // 2. Register Invoice Approval Request if requested
        if (Boolean.TRUE.equals(request.getSubmitApprovalRequest()) || (request.getApprovalReason() != null && !request.getApprovalReason().isBlank())) {
            String appReason = (request.getApprovalReason() != null && !request.getApprovalReason().isBlank())
                    ? request.getApprovalReason().trim()
                    : "Invoice generation billing verification and audit review";

            InvoiceApprovalRequest approval = InvoiceApprovalRequest.builder()
                    .invoiceId(saved.getId())
                    .invoiceNumber(saved.getInvoiceNumber())
                    .patientName(saved.getPatientName())
                    .amount(saved.getTotalAmount())
                    .requestType(InvoiceApprovalRequest.ApprovalType.EDIT)
                    .reason(appReason)
                    .proposedChangesJson("{\"invoiceNumber\":\"" + saved.getInvoiceNumber() + "\",\"totalAmount\":" + saved.getTotalAmount() + ",\"amountPaid\":" + saved.getAmountPaid() + ",\"balanceDue\":" + saved.getBalanceDue() + "}")
                    .requestedByStaffId(staffId)
                    .requestedByStaffName(staffName)
                    .requestedAt(LocalDateTime.now())
                    .status(InvoiceApprovalRequest.ApprovalStatus.PENDING)
                    .build();

            savedApproval = approvalRequestRepository.save(approval);

            auditLogRepository.save(FinancialAuditLog.builder()
                    .action("APPROVAL_REQUESTED")
                    .invoiceId(saved.getId())
                    .invoiceNumber(saved.getInvoiceNumber())
                    .staffId(staffId)
                    .staffName(staffName)
                    .staffRole("RECEPTIONIST")
                    .timestamp(LocalDateTime.now())
                    .previousValue(null)
                    .newValue("approvalType=EDIT, status=PENDING, amount=" + saved.getTotalAmount())
                    .approvalStatus("PENDING")
                    .notes("Governance approval request created for invoice " + saved.getInvoiceNumber())
                    .build());
        }

        BillingDto.InvoiceResponseDto responseDto = mapToInvoiceDto(saved);
        if (savedPayment != null) {
            responseDto.setPaymentId(savedPayment.getId());
            responseDto.setPayment(mapToPaymentDto(savedPayment));
        }
        if (savedApproval != null) {
            responseDto.setApprovalRequestId(savedApproval.getId());
            responseDto.setApprovalStatus("PENDING");
        }
        return responseDto;
    }

    /**
     * AAM-03: Record a payment against an existing invoice.
     */
    @Transactional
    public BillingDto.PaymentResponseDto recordPayment(
            Long invoiceId,
            BillingDto.PaymentRecordRequest request,
            Long staffId,
            String staffName
    ) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", invoiceId));

        if (invoice.getStatus() == Invoice.InvoiceStatus.CANCELLED || invoice.getStatus() == Invoice.InvoiceStatus.REFUNDED) {
            throw new IllegalStateException("Cannot record payment for an invoice with status: " + invoice.getStatus());
        }

        if (invoice.getStatus() == Invoice.InvoiceStatus.PENDING_APPROVAL
                || invoice.getStatus() == Invoice.InvoiceStatus.CANCELLATION_REQUESTED
                || invoice.getStatus() == Invoice.InvoiceStatus.REFUND_REQUESTED) {
            throw new IllegalStateException("Cannot record payment while invoice is pending manager review or approval.");
        }

        if (request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero");
        }

        if (request.getAmount().compareTo(invoice.getBalanceDue()) > 0) {
            throw new IllegalArgumentException("Payment amount (" + request.getAmount() + ") cannot exceed remaining balance (" + invoice.getBalanceDue() + ")");
        }

        BigDecimal prevPaid = invoice.getAmountPaid();
        BigDecimal prevBalance = invoice.getBalanceDue();
        Invoice.InvoiceStatus prevStatus = invoice.getStatus();

        Payment payment = Payment.builder()
                .invoiceId(invoiceId)
                .amount(request.getAmount())
                .paymentMethod(request.getPaymentMethod())
                .status(Payment.PaymentStatus.COMPLETED)
                .paymentDate(LocalDateTime.now())
                .transactionReference(request.getTransactionReference() != null ? request.getTransactionReference() : "TXN-" + System.currentTimeMillis())
                .recordedByStaffId(staffId)
                .recordedByStaffName(staffName)
                .notes(request.getNotes())
                .updatedAt(LocalDateTime.now())
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        // Update invoice amountPaid and balanceDue
        BigDecimal updatedPaid = invoice.getAmountPaid().add(request.getAmount());
        BigDecimal updatedBalance = invoice.getTotalAmount().subtract(updatedPaid);
        invoice.setAmountPaid(updatedPaid);
        invoice.setBalanceDue(updatedBalance);

        if (updatedBalance.compareTo(BigDecimal.ZERO) <= 0) {
            invoice.setStatus(Invoice.InvoiceStatus.PAID);
        } else {
            invoice.setStatus(Invoice.InvoiceStatus.PARTIALLY_PAID);
        }
        invoice.setUpdatedAt(LocalDateTime.now());
        invoiceRepository.save(invoice);

        // AAM-04: Record audit log for payment recording
        auditLogRepository.save(FinancialAuditLog.builder()
                .action("PAYMENT_RECORDED")
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .staffId(staffId)
                .staffName(staffName)
                .staffRole("RECEPTIONIST")
                .timestamp(LocalDateTime.now())
                .previousValue("amountPaid=" + prevPaid + ", balanceDue=" + prevBalance + ", status=" + prevStatus)
                .newValue("amountPaid=" + updatedPaid + ", balanceDue=" + updatedBalance + ", status=" + invoice.getStatus() + ", paymentAmount=" + request.getAmount() + ", method=" + request.getPaymentMethod())
                .approvalStatus("NOT_APPLICABLE")
                .notes("Payment recorded via " + request.getPaymentMethod() + (request.getTransactionReference() != null ? " (Ref: " + request.getTransactionReference() + ")" : ""))
                .build());

        return mapToPaymentDto(savedPayment);
    }

    /**
     * Epic 4: Edit payment when permitted (e.g. adjust amount or payment details).
     */
    @Transactional
    public BillingDto.PaymentResponseDto editPayment(
            Long paymentId,
            BillingDto.PaymentEditRequest request,
            Long staffId,
            String staffName
    ) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", "id", paymentId));

        Invoice invoice = invoiceRepository.findById(payment.getInvoiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", payment.getInvoiceId()));

        if (invoice.getStatus() == Invoice.InvoiceStatus.CANCELLED || invoice.getStatus() == Invoice.InvoiceStatus.REFUNDED) {
            throw new IllegalStateException("Cannot edit payment for an invoice with status: " + invoice.getStatus());
        }

        if (request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero");
        }

        BigDecimal oldAmount = payment.getAmount();
        BigDecimal difference = request.getAmount().subtract(oldAmount);

        // Verify updated paid total doesn't exceed invoice totalAmount or drop below zero
        BigDecimal updatedPaid = invoice.getAmountPaid().add(difference);
        if (updatedPaid.compareTo(invoice.getTotalAmount()) > 0) {
            throw new IllegalArgumentException("Updated payment amount (" + request.getAmount() + ") causes total paid (" + updatedPaid + ") to exceed invoice total (" + invoice.getTotalAmount() + ")");
        }
        if (updatedPaid.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Updated payment amount cannot result in negative total paid amount");
        }

        BigDecimal prevPaid = invoice.getAmountPaid();
        BigDecimal prevBalance = invoice.getBalanceDue();
        Invoice.InvoiceStatus prevStatus = invoice.getStatus();

        // Update payment details
        payment.setAmount(request.getAmount());
        if (request.getPaymentMethod() != null) {
            payment.setPaymentMethod(request.getPaymentMethod());
        }
        if (request.getTransactionReference() != null) {
            payment.setTransactionReference(request.getTransactionReference());
        }
        if (request.getNotes() != null) {
            payment.setNotes(request.getNotes());
        }
        payment.setStatus(Payment.PaymentStatus.EDITED);
        payment.setUpdatedAt(LocalDateTime.now());
        Payment savedPayment = paymentRepository.save(payment);

        // Recalculate invoice balance
        BigDecimal updatedBalance = invoice.getTotalAmount().subtract(updatedPaid);
        invoice.setAmountPaid(updatedPaid);
        invoice.setBalanceDue(updatedBalance);

        if (updatedBalance.compareTo(BigDecimal.ZERO) <= 0) {
            invoice.setStatus(Invoice.InvoiceStatus.PAID);
        } else if (updatedPaid.compareTo(BigDecimal.ZERO) > 0) {
            invoice.setStatus(Invoice.InvoiceStatus.PARTIALLY_PAID);
        } else {
            invoice.setStatus(Invoice.InvoiceStatus.ISSUED);
        }
        invoice.setUpdatedAt(LocalDateTime.now());
        invoiceRepository.save(invoice);

        // Audit Log
        auditLogRepository.save(FinancialAuditLog.builder()
                .action("PAYMENT_UPDATED")
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .staffId(staffId)
                .staffName(staffName)
                .staffRole("RECEPTIONIST")
                .timestamp(LocalDateTime.now())
                .previousValue("paymentId=" + paymentId + ", amount=" + oldAmount + ", invoiceAmountPaid=" + prevPaid + ", balance=" + prevBalance + ", status=" + prevStatus)
                .newValue("paymentId=" + paymentId + ", amount=" + request.getAmount() + ", invoiceAmountPaid=" + updatedPaid + ", balance=" + updatedBalance + ", status=" + invoice.getStatus())
                .approvalStatus("NOT_APPLICABLE")
                .notes("Payment #" + paymentId + " updated by " + staffName)
                .build());

        return mapToPaymentDto(savedPayment);
    }

    /**
     * Epic 4: Process refund associated with an invoice and payment.
     */
    @Transactional
    public BillingDto.RefundResponseDto processRefund(
            Long invoiceId,
            BillingDto.RefundRequestDto request,
            Long staffId,
            String staffName,
            Long approvalRequestId
    ) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", invoiceId));

        if (invoice.getStatus() == Invoice.InvoiceStatus.CANCELLED) {
            throw new IllegalStateException("Cannot process refund on a cancelled invoice.");
        }

        if (request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Refund amount must be greater than zero");
        }

        BigDecimal totalRefundedSoFar = invoice.getTotalRefunded() != null ? invoice.getTotalRefunded() : BigDecimal.ZERO;
        BigDecimal eligibleRefundAmount = invoice.getAmountPaid().subtract(totalRefundedSoFar);

        if (request.getAmount().compareTo(eligibleRefundAmount) > 0) {
            throw new IllegalArgumentException("Refund amount (" + request.getAmount() + ") exceeds eligible paid amount (" + eligibleRefundAmount + ")");
        }

        String refundNumber = "REF-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();

        Payment.PaymentMethod method = request.getRefundMethod() != null ? request.getRefundMethod() : Payment.PaymentMethod.CASH;

        // If specific payment linked, update payment status
        if (request.getPaymentId() != null) {
            var paymentOpt = paymentRepository.findById(request.getPaymentId());
            if (paymentOpt.isPresent()) {
                Payment p = paymentOpt.get();
                p.setStatus(Payment.PaymentStatus.REFUNDED);
                p.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(p);
            }
        }

        Refund refund = Refund.builder()
                .refundNumber(refundNumber)
                .invoiceId(invoice.getId())
                .paymentId(request.getPaymentId())
                .amount(request.getAmount())
                .reason(request.getReason())
                .refundMethod(method)
                .status(Refund.RefundStatus.COMPLETED)
                .processedByStaffId(staffId)
                .processedByStaffName(staffName)
                .approvalRequestId(approvalRequestId)
                .refundDate(LocalDateTime.now())
                .notes(request.getNotes())
                .createdAt(LocalDateTime.now())
                .build();

        Refund savedRefund = refundRepository.save(refund);

        // Update invoice totalRefunded and status
        BigDecimal newTotalRefunded = totalRefundedSoFar.add(request.getAmount());
        invoice.setTotalRefunded(newTotalRefunded);

        if (newTotalRefunded.compareTo(invoice.getAmountPaid()) >= 0) {
            invoice.setStatus(Invoice.InvoiceStatus.REFUNDED);
            invoice.setBalanceDue(BigDecimal.ZERO);
        } else {
            if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0) {
                invoice.setStatus(Invoice.InvoiceStatus.PAID);
            } else {
                invoice.setStatus(Invoice.InvoiceStatus.PARTIALLY_PAID);
            }
        }
        invoice.setUpdatedAt(LocalDateTime.now());
        invoiceRepository.save(invoice);

        // Record Audit Log
        auditLogRepository.save(FinancialAuditLog.builder()
                .action("INVOICE_REFUNDED")
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .staffId(staffId)
                .staffName(staffName)
                .staffRole("BRANCH_MANAGER")
                .timestamp(LocalDateTime.now())
                .previousValue("totalRefunded=" + totalRefundedSoFar + ", status=" + invoice.getStatus())
                .newValue("totalRefunded=" + newTotalRefunded + ", refundAmount=" + request.getAmount() + ", refundNumber=" + refundNumber + ", status=" + invoice.getStatus())
                .approvalStatus("APPROVED")
                .notes("Refund processed: " + request.getReason())
                .build());

        return mapToRefundDto(savedRefund);
    }

    /**
     * Retrieve all refunds for an invoice.
     */
    @Transactional(readOnly = true)
    public List<BillingDto.RefundResponseDto> getRefundsByInvoiceId(Long invoiceId) {
        return refundRepository.findByInvoiceIdOrderByRefundDateDesc(invoiceId)
                .stream()
                .map(this::mapToRefundDto)
                .collect(Collectors.toList());
    }

    /**
     * Retrieve all refunds across the system.
     */
    @Transactional(readOnly = true)
    public List<BillingDto.RefundResponseDto> getAllRefunds() {
        return refundRepository.findAllByOrderByRefundDateDesc()
                .stream()
                .map(this::mapToRefundDto)
                .collect(Collectors.toList());
    }

    /**
     * Retrieve all invoices with optional status filter.
     */
    @Transactional(readOnly = true)
    public List<BillingDto.InvoiceResponseDto> getAllInvoices(Invoice.InvoiceStatus status) {
        List<Invoice> invoices = (status != null) ? invoiceRepository.findByStatusOrderByIdDesc(status) : invoiceRepository.findAllByOrderByIdDesc();
        return invoices.stream().map(this::mapToInvoiceDto).collect(Collectors.toList());
    }

    /**
     * Retrieve single invoice by ID.
     */
    @Transactional(readOnly = true)
    public BillingDto.InvoiceResponseDto getInvoiceById(Long id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", id));
        return mapToInvoiceDto(invoice);
    }

    /**
     * Retrieve all payments for an invoice.
     */
    @Transactional(readOnly = true)
    public List<BillingDto.PaymentResponseDto> getPaymentsByInvoiceId(Long invoiceId) {
        return paymentRepository.findByInvoiceId(invoiceId)
                .stream()
                .map(this::mapToPaymentDto)
                .collect(Collectors.toList());
    }

    /**
     * Retrieve all financial audit logs for a given invoice.
     */
    @Transactional(readOnly = true)
    public List<BillingDto.AuditLogResponseDto> getAuditLogsByInvoiceId(Long invoiceId) {
        return auditLogRepository.findByInvoiceIdOrderByTimestampDesc(invoiceId)
                .stream()
                .map(this::mapToAuditDto)
                .collect(Collectors.toList());
    }

    /**
     * Retrieve all financial audit logs across the system.
     */
    @Transactional(readOnly = true)
    public List<BillingDto.AuditLogResponseDto> getAllAuditLogs() {
        return auditLogRepository.findAllByOrderByTimestampDesc()
                .stream()
                .map(this::mapToAuditDto)
                .collect(Collectors.toList());
    }

    private String calculatePaymentStatus(Invoice invoice) {
        if (invoice.getStatus() == Invoice.InvoiceStatus.CANCELLED) return "CANCELLED";
        if (invoice.getStatus() == Invoice.InvoiceStatus.REFUNDED) return "REFUNDED";
        if (invoice.getAmountPaid().compareTo(BigDecimal.ZERO) == 0) return "UNPAID";
        if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0) return "PAID";
        return "PARTIALLY_PAID";
    }

    public BillingDto.InvoiceResponseDto mapToInvoiceDto(Invoice invoice) {
        List<BillingDto.InvoiceItemResponse> itemDtos = invoice.getItems().stream()
                .map(item -> BillingDto.InvoiceItemResponse.builder()
                        .id(item.getId())
                        .description(item.getDescription())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .totalPrice(item.getTotalPrice())
                        .build())
                .collect(Collectors.toList());

        return BillingDto.InvoiceResponseDto.builder()
                .id(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .patientId(invoice.getPatientId())
                .patientName(invoice.getPatientName())
                .patientContact(invoice.getPatientContact())
                .doctorId(invoice.getDoctorId())
                .doctorName(invoice.getDoctorName())
                .visitId(invoice.getVisitId())
                .appointmentId(invoice.getAppointmentId())
                .followUpId(invoice.getFollowUpId())
                .serviceReference(invoice.getServiceReference())
                .treatmentType(invoice.getTreatmentType())
                .issueDate(invoice.getIssueDate())
                .dueDate(invoice.getDueDate())
                .subtotal(invoice.getSubtotal())
                .tax(invoice.getTax())
                .discount(invoice.getDiscount())
                .totalAmount(invoice.getTotalAmount())
                .amountPaid(invoice.getAmountPaid())
                .balanceDue(invoice.getBalanceDue())
                .totalRefunded(invoice.getTotalRefunded() != null ? invoice.getTotalRefunded() : BigDecimal.ZERO)
                .paymentStatus(calculatePaymentStatus(invoice))
                .status(invoice.getStatus())
                .notes(invoice.getNotes())
                .createdByStaffId(invoice.getCreatedByStaffId())
                .createdByStaffName(invoice.getCreatedByStaffName())
                .items(itemDtos)
                .createdAt(invoice.getCreatedAt())
                .build();
    }

    private BillingDto.AuditLogResponseDto mapToAuditDto(FinancialAuditLog log) {
        return BillingDto.AuditLogResponseDto.builder()
                .id(log.getId())
                .action(log.getAction())
                .invoiceId(log.getInvoiceId())
                .invoiceNumber(log.getInvoiceNumber())
                .staffId(log.getStaffId())
                .staffName(log.getStaffName())
                .staffRole(log.getStaffRole())
                .timestamp(log.getTimestamp())
                .previousValue(log.getPreviousValue())
                .newValue(log.getNewValue())
                .approvalStatus(log.getApprovalStatus())
                .notes(log.getNotes())
                .build();
    }

    public BillingDto.PaymentResponseDto mapToPaymentDto(Payment payment) {
        return BillingDto.PaymentResponseDto.builder()
                .id(payment.getId())
                .invoiceId(payment.getInvoiceId())
                .amount(payment.getAmount())
                .paymentMethod(payment.getPaymentMethod())
                .status(payment.getStatus() != null ? payment.getStatus() : Payment.PaymentStatus.COMPLETED)
                .paymentDate(payment.getPaymentDate())
                .transactionReference(payment.getTransactionReference())
                .recordedByStaffId(payment.getRecordedByStaffId())
                .recordedByStaffName(payment.getRecordedByStaffName())
                .notes(payment.getNotes())
                .build();
    }

    public BillingDto.RefundResponseDto mapToRefundDto(Refund refund) {
        return BillingDto.RefundResponseDto.builder()
                .id(refund.getId())
                .refundNumber(refund.getRefundNumber())
                .invoiceId(refund.getInvoiceId())
                .paymentId(refund.getPaymentId())
                .amount(refund.getAmount())
                .reason(refund.getReason())
                .refundMethod(refund.getRefundMethod())
                .status(refund.getStatus())
                .processedByStaffId(refund.getProcessedByStaffId())
                .processedByStaffName(refund.getProcessedByStaffName())
                .refundDate(refund.getRefundDate())
                .notes(refund.getNotes())
                .build();
    }
}