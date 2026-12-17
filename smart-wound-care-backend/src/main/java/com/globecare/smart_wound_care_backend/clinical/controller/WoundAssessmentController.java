package com.globecare.smart_wound_care_backend.clinical.controller;

import com.globecare.smart_wound_care_backend.clinical.dto.WoundAssessmentDto;
import com.globecare.smart_wound_care_backend.clinical.service.WoundAssessmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assessments")
@RequiredArgsConstructor
public class WoundAssessmentController {
    private final WoundAssessmentService service;

    // Staff can view assessments for any wound case; a patient token can
    // only view assessments for a wound case that belongs to them (Patient
    // Portal "Healing Progress" chart). Ownership is resolved by looking up
    // the wound case's own patientId, since woundCaseId alone doesn't say
    // who it belongs to.
    @PreAuthorize("@patientAccessGuard.ownsWoundCase(authentication, #woundCaseId)")
    @GetMapping("/wound/{woundCaseId}")
    public ResponseEntity<List<WoundAssessmentDto>> getAssessmentsByWoundCaseId(@PathVariable Long woundCaseId) {
        return ResponseEntity.ok(service.getAssessmentsByWoundCaseId(woundCaseId));
    }

    // Not used by the Patient Portal — staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/{id}")
    public ResponseEntity<WoundAssessmentDto> getAssessmentById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getAssessmentById(id));
    }

    // Stage 1 of the workflow — only the doctor records the initial exam and
    // the dressing/treatment instructions the nurse will carry out.
    @PreAuthorize("hasRole('DOCTOR')")
    @PostMapping
    public ResponseEntity<WoundAssessmentDto> createAssessment(@Valid @RequestBody WoundAssessmentDto dto) {
        return ResponseEntity.ok(service.createAssessment(dto));
    }

    // Stage 2 — only the nurse marks the dressing as done and records what
    // she did. Wound photos are uploaded separately via /api/wound-images
    // (also nurse-only) against the same woundCaseId.
    @PreAuthorize("hasRole('NURSE')")
    @PutMapping("/{id}/nurse-care")
    public ResponseEntity<WoundAssessmentDto> completeNurseCare(
            @PathVariable Long id,
            @Valid @RequestBody com.globecare.smart_wound_care_backend.clinical.dto.NurseCareRequestDto request) {
        return ResponseEntity.ok(service.completeNurseCare(id, request));
    }

    // Stage 3 — only the doctor validates (or rejects for revision) what the
    // nurse did, after reviewing her notes and the uploaded images.
    @PreAuthorize("hasRole('DOCTOR')")
    @PutMapping("/{id}/validate")
    public ResponseEntity<WoundAssessmentDto> validateAssessment(
            @PathVariable Long id,
            @Valid @RequestBody com.globecare.smart_wound_care_backend.clinical.dto.DoctorValidationRequestDto request) {
        return ResponseEntity.ok(service.validateAssessment(id, request));
    }
}