package com.globecare.smart_wound_care_backend.clinical.controller;

import com.globecare.smart_wound_care_backend.clinical.dto.WoundDto;
import com.globecare.smart_wound_care_backend.clinical.service.WoundService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wound-cases")
@RequiredArgsConstructor
public class WoundController {
    private final WoundService service;
    private final com.globecare.smart_wound_care_backend.admin.repository.StaffRepository staffRepository;

    // Every wound case across every patient — staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping
    public ResponseEntity<List<WoundDto>> getAllCases() {
        return ResponseEntity.ok(service.getAllCases());
    }

    // Active doctors and nurses, for the Provider Name dropdown on Treatment Notes.
    // Only id/name/role are exposed (no emails, phones or password hashes).
    @PreAuthorize("hasAnyRole('DOCTOR','NURSE')")
    @GetMapping("/providers")
    public ResponseEntity<List<java.util.Map<String, Object>>> getProviders() {
        List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();
        for (var role : List.of(com.globecare.smart_wound_care_backend.admin.entity.Role.DOCTOR,
                com.globecare.smart_wound_care_backend.admin.entity.Role.NURSE)) {
            for (var s : staffRepository.findByRoleAndActive(role, true)) {
                java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
                m.put("username", s.getUsername());
                m.put("fullName", s.getFullName());
                m.put("role", s.getRole().name());
                result.add(m);
            }
        }
        return ResponseEntity.ok(result);
    }

    // Staff-only helper for the "New Wound Case" form.
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/next-id")
    public ResponseEntity<java.util.Map<String, String>> getNextWoundId() {
        return ResponseEntity.ok(java.util.Map.of("nextWoundId", service.getNextWoundId()));
    }

    // Staff can view any patient's wound cases; a patient token can only
    // view its own (Patient Portal "Healing Progress" tab).
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<WoundDto>> getCasesByPatientId(@PathVariable String patientId) {
        return ResponseEntity.ok(service.getCasesByPatientId(patientId));
    }

    // Looked up by internal numeric ID with no patientId on the path to
    // check ownership against — staff only for now (nothing in the Patient
    // Portal calls this; it reads a single case by ID for staff pages like
    // Wound Case Detail).
    @PreAuthorize("!hasRole('PATIENT')")
    @GetMapping("/{id}")
    public ResponseEntity<WoundDto> getCaseById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getCaseById(id));
    }

    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping
    public ResponseEntity<WoundDto> createCase(@Valid @RequestBody WoundDto dto) {
        return ResponseEntity.ok(service.createCase(dto));
    }

    @PreAuthorize("!hasRole('PATIENT')")
    @PutMapping("/{id}")
    public ResponseEntity<WoundDto> updateCase(@PathVariable Long id, @Valid @RequestBody WoundDto dto) {
        return ResponseEntity.ok(service.updateCase(id, dto));
    }

    @PreAuthorize("!hasRole('PATIENT')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCase(@PathVariable Long id) {
        service.deleteCase(id);
        return ResponseEntity.noContent().build();
    }
}