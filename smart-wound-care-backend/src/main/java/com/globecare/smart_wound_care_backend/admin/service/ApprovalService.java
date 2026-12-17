package com.globecare.smart_wound_care_backend.admin.service;

import com.globecare.smart_wound_care_backend.admin.dto.ApprovalDto;
import com.globecare.smart_wound_care_backend.admin.dto.BillingDto;
import com.globecare.smart_wound_care_backend.admin.entity.FinancialAuditLog;
import com.globecare.smart_wound_care_backend.admin.entity.Invoice;
import com.globecare.smart_wound_care_backend.admin.entity.InvoiceApprovalRequest;
import com.globecare.smart_wound_care_backend.admin.entity.Payment;
import com.globecare.smart_wound_care_backend.admin.repository.FinancialAuditLogRepository;
import com.globecare.smart_wound_care_backend.admin.repository.InvoiceApprovalRequestRepository;
import com.globecare.smart_wound_care_backend.admin.repository.InvoiceRepository;
import com.globecare.smart_wound_care_backend.common.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service handling financial modification approvals by the Branch Manager.
 *
 * User Story:
 * - AAM-04: Approve invoice edits, cancellations, and refunds with audit trail
 */
@Service
public class ApprovalService {

    private final InvoiceApprovalRequestRepository approvalRepository;
    private final InvoiceRepository invoiceRepository;
    private final FinancialAuditLogRepository auditLogRepository;
    private final BillingService billingService;

    public ApprovalService(
            InvoiceApprovalRequestRepository approvalRepository,
            InvoiceRepository invoiceRepository,
            FinancialAuditLogRepository auditLogRepository,
            BillingService billingService
    ) {
        this.approvalRepository = approvalRepository;
        this.invoiceRepository = invoiceRepository;
        this.auditLogRepository = auditLogRepository;
        this.billingService = billingService;
    }

    /**
     * Staff/Receptionist submits a change request (Edit, Cancellation, Refund) for approval.
     */
    @Transactional
    public ApprovalDto.ApprovalResponseDto submitApprovalRequest(
            ApprovalDto.ApprovalCreateRequest request,
            Long staffId,
            String staffName
    ) {
        Invoice invoice = invoiceRepository.findById(request.getInvoiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", request.getInvoiceId()));

        // Business Rule Validations:
        if (request.getRequestType() == InvoiceApprovalRequest.ApprovalType.CANCELLATION) {
            if (invoice.getStatus() == Invoice.InvoiceStatus.CANCELLED) {
                throw new IllegalArgumentException("Cannot request cancellation: Invoice " + invoice.getInvoiceNumber() + " is already cancelled.");
            }
            if (invoice.getStatus() == Invoice.InvoiceStatus.REFUNDED) {
                throw new IllegalArgumentException("Cannot request cancellation: Invoice " + invoice.getInvoiceNumber() + " has already been refunded.");
            }
        } else if (request.getRequestType() == InvoiceApprovalRequest.ApprovalType.REFUND) {
            if (invoice.getStatus() == Invoice.InvoiceStatus.REFUNDED) {
                throw new IllegalArgumentException("Cannot request refund: Invoice " + invoice.getInvoiceNumber() + " is already refunded.");
            }
            if (invoice.getAmountPaid().compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Cannot request refund: No payments have been recorded for invoice " + invoice.getInvoiceNumber() + " (Amount paid: 0.00).");
            }
        } else if (request.getRequestType() == InvoiceApprovalRequest.ApprovalType.EDIT) {
            if (invoice.getStatus() == Invoice.InvoiceStatus.CANCELLED || invoice.getStatus() == Invoice.InvoiceStatus.REFUNDED) {
                throw new IllegalArgumentException("Cannot request edit: Invoice is currently in " + invoice.getStatus() + " status.");
            }
        }

        Invoice.InvoiceStatus prevStatus = invoice.getStatus();

        InvoiceApprovalRequest approval = InvoiceApprovalRequest.builder()
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .patientName(invoice.getPatientName())
                .amount(invoice.getTotalAmount())
                .requestType(request.getRequestType())
                .reason(request.getReason())
                .proposedChangesJson(request.getProposedChangesJson())
                .requestedByStaffId(staffId)
                .requestedByStaffName(staffName)
                .requestedAt(LocalDateTime.now())
                .status(InvoiceApprovalRequest.ApprovalStatus.PENDING)
                .build();

        // Update controlled status flow
        if (request.getRequestType() == InvoiceApprovalRequest.ApprovalType.CANCELLATION) {
            invoice.setStatus(Invoice.InvoiceStatus.CANCELLATION_REQUESTED);
        } else if (request.getRequestType() == InvoiceApprovalRequest.ApprovalType.REFUND) {
            invoice.setStatus(Invoice.InvoiceStatus.REFUND_REQUESTED);
        } else if (request.getRequestType() == InvoiceApprovalRequest.ApprovalType.EDIT) {
            invoice.setStatus(Invoice.InvoiceStatus.EDIT_REQUESTED);
        } else {
            invoice.setStatus(Invoice.InvoiceStatus.PENDING_APPROVAL);
        }

        invoice.setUpdatedAt(LocalDateTime.now());
        invoiceRepository.save(invoice);

        InvoiceApprovalRequest saved = approvalRepository.save(approval);

        // AAM-04: Record audit log for approval request
        auditLogRepository.save(FinancialAuditLog.builder()
                .action("APPROVAL_REQUESTED")
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .staffId(staffId)
                .staffName(staffName)
                .staffRole("RECEPTIONIST")
                .timestamp(LocalDateTime.now())
                .previousValue("status=" + prevStatus + ", amountPaid=" + invoice.getAmountPaid() + ", balanceDue=" + invoice.getBalanceDue())
                .newValue("requestType=" + request.getRequestType() + ", status=" + invoice.getStatus() + ", reason=" + request.getReason() + (request.getProposedChangesJson() != null ? ", changes=" + request.getProposedChangesJson() : ""))
                .approvalStatus("PENDING")
                .notes("Approval request submitted for " + request.getRequestType() + " by " + staffName)
                .build());

        return mapToDto(saved);
    }

    /**
     * AAM-04: Branch Manager reviews and approves or rejects the change request.
     */
    @Transactional
    public ApprovalDto.ApprovalResponseDto processApprovalDecision(
            Long approvalId,
            ApprovalDto.ApprovalDecisionRequest decision,
            Long managerId,
            String managerName
    ) {
        InvoiceApprovalRequest approval = approvalRepository.findById(approvalId)
                .orElseThrow(() -> new ResourceNotFoundException("Approval Request", "id", approvalId));

        if (approval.getStatus() != InvoiceApprovalRequest.ApprovalStatus.PENDING) {
            throw new IllegalStateException("Approval request has already been processed: " + approval.getStatus());
        }

        approval.setStatus(decision.getStatus());
        approval.setReviewedByStaffId(managerId);
        approval.setReviewedByStaffName(managerName);
        approval.setReviewedAt(LocalDateTime.now());
        approval.setManagerComments(decision.getManagerComments());

        Invoice invoice = invoiceRepository.findById(approval.getInvoiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice", "id", approval.getInvoiceId()));

        String action;
        String prevVal = "status=" + invoice.getStatus() + ", balanceDue=" + invoice.getBalanceDue();
        String newVal;

        if (decision.getStatus() == InvoiceApprovalRequest.ApprovalStatus.APPROVED) {
            // Apply corresponding changes to the invoice
            switch (approval.getRequestType()) {
                case CANCELLATION:
                    invoice.setStatus(Invoice.InvoiceStatus.CANCELLED);
                    invoice.setBalanceDue(BigDecimal.ZERO);
                    invoice.setUpdatedAt(LocalDateTime.now());
                    invoiceRepository.save(invoice);
                    action = "INVOICE_CANCELLED";
                    newVal = "status=CANCELLED, balanceDue=0.00";
                    break;
                case REFUND:
                    BigDecimal refundAmount = invoice.getAmountPaid();
                    Long paymentId = null;
                    if (approval.getProposedChangesJson() != null && !approval.getProposedChangesJson().isBlank()) {
                        try {
                            com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(approval.getProposedChangesJson());
                            if (node.has("refundAmount") && !node.get("refundAmount").isNull()) {
                                refundAmount = new BigDecimal(node.get("refundAmount").asText());
                            }
                            if (node.has("paymentId") && !node.get("paymentId").isNull()) {
                                paymentId = node.get("paymentId").asLong();
                            }
                        } catch (Exception ignored) {}
                    }

                    billingService.processRefund(
                            invoice.getId(),
                            BillingDto.RefundRequestDto.builder()
                                    .invoiceId(invoice.getId())
                                    .paymentId(paymentId)
                                    .amount(refundAmount)
                                    .reason(approval.getReason())
                                    .refundMethod(Payment.PaymentMethod.CASH)
                                    .notes("Manager Approved: " + (decision.getManagerComments() != null ? decision.getManagerComments() : "Approved"))
                                    .build(),
                            managerId,
                            managerName,
                            approval.getId()
                    );
                    action = "INVOICE_REFUNDED";
                    newVal = "status=REFUNDED, refundAmount=" + refundAmount + ", balanceDue=0.00";
                    break;
                case EDIT:
                    if (approval.getProposedChangesJson() != null && !approval.getProposedChangesJson().isBlank()) {
                        try {
                            com.fasterxml.jackson.databind.JsonNode node = new com.fasterxml.jackson.databind.ObjectMapper().readTree(approval.getProposedChangesJson());
                            if (node.has("notes") && !node.get("notes").isNull()) {
                                invoice.setNotes(node.get("notes").asText());
                            }
                            if (node.has("discount") && !node.get("discount").isNull()) {
                                BigDecimal newDiscount = new BigDecimal(node.get("discount").asText());
                                invoice.setDiscount(newDiscount);
                                BigDecimal taxable = invoice.getSubtotal().subtract(newDiscount);
                                if (taxable.compareTo(BigDecimal.ZERO) < 0) taxable = BigDecimal.ZERO;
                                BigDecimal total = taxable.add(invoice.getTax());
                                invoice.setTotalAmount(total);
                                BigDecimal newBalance = total.subtract(invoice.getAmountPaid());
                                invoice.setBalanceDue(newBalance.compareTo(BigDecimal.ZERO) > 0 ? newBalance : BigDecimal.ZERO);
                            }
                        } catch (Exception ignored) {}
                    }
                    if (invoice.getAmountPaid().compareTo(BigDecimal.ZERO) > 0) {
                        invoice.setStatus(invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0 ? Invoice.InvoiceStatus.PAID : Invoice.InvoiceStatus.PARTIALLY_PAID);
                    } else {
                        invoice.setStatus(Invoice.InvoiceStatus.ISSUED);
                    }
                    invoice.setUpdatedAt(LocalDateTime.now());
                    invoiceRepository.save(invoice);
                    action = "INVOICE_EDITED";
                    newVal = "status=" + invoice.getStatus() + ", total=" + invoice.getTotalAmount() + ", balance=" + invoice.getBalanceDue();
                    break;
                default:
                    action = "APPROVAL_APPROVED";
                    newVal = "status=" + invoice.getStatus();
            }
        } else {
            // Revert back to original status if rejected
            if (invoice.getAmountPaid().compareTo(BigDecimal.ZERO) > 0) {
                invoice.setStatus(invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0 ? Invoice.InvoiceStatus.PAID : Invoice.InvoiceStatus.PARTIALLY_PAID);
            } else {
                invoice.setStatus(Invoice.InvoiceStatus.ISSUED);
            }
            invoice.setUpdatedAt(LocalDateTime.now());
            invoiceRepository.save(invoice);
            action = "APPROVAL_REJECTED";
            newVal = "status=" + invoice.getStatus() + ", comments=" + (decision.getManagerComments() != null ? decision.getManagerComments() : "None");
        }

        InvoiceApprovalRequest saved = approvalRepository.save(approval);

        // AAM-04: Record audit log for approval decision
        auditLogRepository.save(FinancialAuditLog.builder()
                .action(action)
                .invoiceId(invoice.getId())
                .invoiceNumber(invoice.getInvoiceNumber())
                .staffId(managerId)
                .staffName(managerName)
                .staffRole("BRANCH_MANAGER")
                .timestamp(LocalDateTime.now())
                .previousValue(prevVal)
                .newValue(newVal)
                .approvalStatus(decision.getStatus().name())
                .notes("Decision: " + decision.getStatus() + (decision.getManagerComments() != null ? " - " + decision.getManagerComments() : ""))
                .build());

        return mapToDto(saved);
    }

    /**
     * Retrieve approval requests with optional status and keyword search filters.
     */
    @Transactional(readOnly = true)
    public List<ApprovalDto.ApprovalResponseDto> getApprovalRequests(InvoiceApprovalRequest.ApprovalStatus status, String search) {
        List<InvoiceApprovalRequest> requests;
        if (search != null && !search.trim().isEmpty()) {
            requests = approvalRepository.searchApprovalRequests(status, search.trim());
        } else if (status != null) {
            requests = approvalRepository.findByStatusOrderByIdDesc(status);
        } else {
            requests = approvalRepository.findByOrderByIdDesc();
        }

        return requests.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    /**
     * Retrieve all approval requests (filtered by status or all).
     */
    @Transactional(readOnly = true)
    public List<ApprovalDto.ApprovalResponseDto> getApprovalRequests(InvoiceApprovalRequest.ApprovalStatus status) {
        return getApprovalRequests(status, null);
    }

    /**
     * Get single approval request details.
     */
    @Transactional(readOnly = true)
    public ApprovalDto.ApprovalResponseDto getApprovalById(Long id) {
        InvoiceApprovalRequest req = approvalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Approval Request", "id", id));
        return mapToDto(req);
    }

    private ApprovalDto.ApprovalResponseDto mapToDto(InvoiceApprovalRequest req) {
        return ApprovalDto.ApprovalResponseDto.builder()
                .id(req.getId())
                .invoiceId(req.getInvoiceId())
                .invoiceNumber(req.getInvoiceNumber())
                .patientName(req.getPatientName())
                .amount(req.getAmount())
                .requestType(req.getRequestType())
                .reason(req.getReason())
                .proposedChangesJson(req.getProposedChangesJson())
                .requestedByStaffId(req.getRequestedByStaffId())
                .requestedByStaffName(req.getRequestedByStaffName())
                .requestedAt(req.getRequestedAt())
                .status(req.getStatus())
                .reviewedByStaffId(req.getReviewedByStaffId())
                .reviewedByStaffName(req.getReviewedByStaffName())
                .reviewedAt(req.getReviewedAt())
                .managerComments(req.getManagerComments())
                .build();
    }
}
