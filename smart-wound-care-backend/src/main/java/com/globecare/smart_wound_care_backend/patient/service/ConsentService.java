package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.ConsentRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ConsentResponse;

import java.util.List;

public interface ConsentService {
    ConsentResponse createConsent(String patientId, ConsentRequest request);
    List<ConsentResponse> getConsents(String patientId);
    ConsentResponse withdrawConsent(Long consentId);
    boolean hasActiveConsent(String patientId, String consentType);
    List<ConsentResponse> getAllConsents();
    ConsentResponse updateConsentType(Long consentId, String consentType);
    void deleteConsent(Long consentId, String patientId);
}