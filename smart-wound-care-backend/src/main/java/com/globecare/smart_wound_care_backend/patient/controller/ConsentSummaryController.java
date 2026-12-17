package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.ConsentResponse;
import com.globecare.smart_wound_care_backend.patient.service.ConsentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Admin/clinical consent-management overview across every patient — staff
// only. The Patient Portal uses /api/patients/{patientId}/consents instead.
@PreAuthorize("!hasRole('PATIENT')")
@RestController
@RequestMapping("/api/consents")
public class ConsentSummaryController {

    @Autowired
    private ConsentService consentService;

    @GetMapping("/all")
    public ApiResponse<List<ConsentResponse>> getAllConsents() {
        return ApiResponse.success("All consents retrieved", consentService.getAllConsents());
    }

    @PatchMapping("/{consentId}/withdraw")
    public ApiResponse<ConsentResponse> withdrawConsent(@PathVariable Long consentId) {
        ConsentResponse response = consentService.withdrawConsent(consentId);
        return ApiResponse.success("Consent deactivated", response);
    }

    @PatchMapping("/{consentId}/type")
    public ApiResponse<ConsentResponse> updateConsentType(
            @PathVariable Long consentId,
            @RequestBody java.util.Map<String, String> body) {
        ConsentResponse response = consentService.updateConsentType(consentId, body.get("consentType"));
        return ApiResponse.success("Consent type updated", response);
    }
}