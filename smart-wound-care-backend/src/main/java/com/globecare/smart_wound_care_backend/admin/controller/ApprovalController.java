package com.globecare.smart_wound_care_backend.admin.controller;

import com.globecare.smart_wound_care_backend.admin.dto.ApprovalDto;
import com.globecare.smart_wound_care_backend.admin.entity.InvoiceApprovalRequest;
import com.globecare.smart_wound_care_backend.admin.service.ApprovalService;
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
 * Controller for Financial Changes Approval Workflow.
 *
 * User Story:
 * - AAM-04: As a branch manager, I want to approve invoice edits, cancellations, and refunds
 */
@RestController
@RequestMapping("/api/billing/approvals")
public class ApprovalController {

    private final ApprovalService approvalService;
    private final com.globecare.smart_wound_care_backend.admin.repository.StaffRepository staffRepository;

    public ApprovalController(
            ApprovalService approvalService,
            com.globecare.smart_wound_care_backend.admin.repository.StaffRepository staffRepository
    ) {
        this.approvalService = approvalService;
        this.staffRepository = staffRepository;
    }

    /**
     * Submit an approval request (Edit, Cancellation, Refund).
     */
    @PostMapping("/request")
    public ResponseEntity<ApiResponse<ApprovalDto.ApprovalResponseDto>> submitRequest(
            @Valid @RequestBody ApprovalDto.ApprovalCreateRequest request,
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
        ApprovalDto.ApprovalResponseDto response = approvalService.submitApprovalRequest(request, staffId, staffName);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Approval request submitted successfully", response));
    }

    /**
     * Get all approval requests (filtered by PENDING, APPROVED, REJECTED or all, with optional search query).
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<ApprovalDto.ApprovalResponseDto>>> getApprovalRequests(
            @RequestParam(required = false) InvoiceApprovalRequest.ApprovalStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String q
    ) {
        String searchTerm = (search != null && !search.isBlank()) ? search : q;
        List<ApprovalDto.ApprovalResponseDto> list = approvalService.getApprovalRequests(status, searchTerm);
        return ResponseEntity.ok(ApiResponse.success("Approval requests retrieved", list));
    }

    /**
     * Get single approval request by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ApprovalDto.ApprovalResponseDto>> getApprovalById(@PathVariable Long id) {
        ApprovalDto.ApprovalResponseDto req = approvalService.getApprovalById(id);
        return ResponseEntity.ok(ApiResponse.success("Approval request details", req));
    }

    /**
     * AAM-04: Branch Manager decides (Approve / Reject) on a financial change request.
     */
    @PutMapping("/{id}/decide")
    @PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN', 'ADMINISTRATOR')")
    public ResponseEntity<ApiResponse<ApprovalDto.ApprovalResponseDto>> processDecision(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalDto.ApprovalDecisionRequest decision,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Long managerId = 1L;
        String managerName = "Branch Manager";
        if (userDetails != null) {
            managerName = userDetails.getUsername();
            var staffOpt = staffRepository.findByUsername(userDetails.getUsername());
            if (staffOpt.isPresent()) {
                managerId = staffOpt.get().getId();
                managerName = staffOpt.get().getFullName() != null ? staffOpt.get().getFullName() : staffOpt.get().getUsername();
            }
        }
        ApprovalDto.ApprovalResponseDto response = approvalService.processApprovalDecision(id, decision, managerId, managerName);
        return ResponseEntity.ok(ApiResponse.success("Approval decision recorded successfully", response));
    }
}