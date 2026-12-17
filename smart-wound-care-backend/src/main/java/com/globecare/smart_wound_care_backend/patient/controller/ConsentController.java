package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ConsentRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ConsentResponse;
import com.globecare.smart_wound_care_backend.patient.service.ConsentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/consents")
public class ConsentController {

    @Autowired
    private ConsentService consentService;

    // Recording consent is a clinical/reception action — staff only.
    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping
    public ApiResponse<ConsentResponse> createConsent(
            @PathVariable String patientId,
            @RequestBody ConsentRequest request) {
        ConsentResponse response = consentService.createConsent(patientId, request);
        return ApiResponse.success("Consent recorded", response);
    }

    // Staff can view any patient's consents; a patient token can only view
    // its own (Patient Portal "Consent" tab).
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping
    public ApiResponse<List<ConsentResponse>> getConsents(@PathVariable String patientId) {
        List<ConsentResponse> consents = consentService.getConsents(patientId);
        return ApiResponse.success("Consents retrieved", consents);
    }

    // Upload scanned signed consent document — staff only (this is the
    // reception/clinical workflow for filed paperwork, not a patient
    // self-service action).
    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping("/upload")
    public ApiResponse<String> uploadScannedConsent(
            @PathVariable String patientId,
            @RequestParam("file") MultipartFile file) throws IOException {

        String uploadDir = "uploads/consents/";
        File dir = new File(uploadDir);
        if (!dir.exists()) dir.mkdirs();

        String fileName = patientId + "_" + System.currentTimeMillis() + "_" + file.getOriginalFilename();
        Path path = Paths.get(uploadDir + fileName);
        Files.write(path, file.getBytes());

        return ApiResponse.success("File uploaded", uploadDir + fileName);
    }

    // Patient (portal): withdraws their own consent — fully deleted.
    // ConsentServiceImpl.deleteConsent() already double-checks the
    // consentId actually belongs to patientId; this just makes sure the
    // caller IS that patientId (or staff) in the first place.
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @DeleteMapping("/{consentId}")
    public ApiResponse<String> patientWithdrawConsent(
            @PathVariable String patientId,
            @PathVariable Long consentId) {
        consentService.deleteConsent(consentId, patientId);
        return ApiResponse.success("Consent withdrawn and removed", null);
    }
}