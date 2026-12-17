package com.globecare.smart_wound_care_backend.admin.controller;

import com.globecare.smart_wound_care_backend.admin.dto.StaffDto;
import com.globecare.smart_wound_care_backend.admin.entity.Role;
import com.globecare.smart_wound_care_backend.admin.service.StaffService;
import com.globecare.smart_wound_care_backend.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller for Staff Account Management and Role Assignment.
 * Strictly restricted to Administrator (ADMIN / ADMINISTRATOR) accounts.
 *
 * User Stories:
 * - AAM-02: As an administrator, I want to add and update staff accounts and assign roles
 * - AAM-05: As an administrator, I want to deactivate staff accounts
 */
@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('ADMIN', 'ADMINISTRATOR')")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    /**
     * Get list of all staff accounts (Admin only).
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<StaffDto.StaffResponseDto>>> getAllStaff(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean active
    ) {
        List<StaffDto.StaffResponseDto> staffList = (role != null)
                ? staffService.getStaffByRole(role)
                : staffService.getAllStaff();

        if (active != null) {
            staffList = staffList.stream()
                    .filter(s -> s.isActive() == active)
                    .toList();
        }

        return ResponseEntity.ok(ApiResponse.success("Staff members retrieved", staffList));
    }

    /**
     * Get staff account details by ID (Admin only).
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffDto.StaffResponseDto>> getStaffById(@PathVariable Long id) {
        StaffDto.StaffResponseDto staff = staffService.getStaffById(id);
        return ResponseEntity.ok(ApiResponse.success("Staff member retrieved", staff));
    }

    /**
     * AAM-02: Create a new staff account with role assignment (Admin only).
     */
    @PostMapping
    public ResponseEntity<ApiResponse<StaffDto.StaffResponseDto>> createStaff(@Valid @RequestBody StaffDto.StaffCreateRequest request) {
        StaffDto.StaffResponseDto created = staffService.createStaff(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Staff member created successfully", created));
    }

    /**
     * AAM-02: Update staff details and role (Admin only).
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffDto.StaffResponseDto>> updateStaff(
            @PathVariable Long id,
            @Valid @RequestBody StaffDto.StaffUpdateRequest request
    ) {
        StaffDto.StaffResponseDto updated = staffService.updateStaff(id, request);
        return ResponseEntity.ok(ApiResponse.success("Staff member updated successfully", updated));
    }

    /**
     * AAM-05: Deactivate staff account (Admin only).
     */
    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<ApiResponse<StaffDto.StaffResponseDto>> deactivateStaff(@PathVariable Long id) {
        StaffDto.StaffResponseDto deactivated = staffService.deactivateStaff(id);
        return ResponseEntity.ok(ApiResponse.success("Staff account deactivated successfully", deactivated));
    }

    /**
     * Delete staff account permanently (Admin only).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteStaff(@PathVariable Long id) {
        staffService.deleteStaff(id);
        return ResponseEntity.ok(ApiResponse.success("Staff member deleted successfully", null));
    }

    /**
     * Reactivate staff account (Admin only).
     */
    @PatchMapping("/{id}/activate")
    public ResponseEntity<ApiResponse<StaffDto.StaffResponseDto>> activateStaff(@PathVariable Long id) {
        StaffDto.StaffResponseDto activated = staffService.activateStaff(id);
        return ResponseEntity.ok(ApiResponse.success("Staff account activated successfully", activated));
    }
}
