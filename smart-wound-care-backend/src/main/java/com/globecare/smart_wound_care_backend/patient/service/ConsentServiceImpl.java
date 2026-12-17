package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.ConsentRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ConsentResponse;
import com.globecare.smart_wound_care_backend.patient.entity.Consent;
import com.globecare.smart_wound_care_backend.patient.repository.ConsentRepository;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ConsentServiceImpl implements ConsentService {

    @Autowired
    private ConsentRepository consentRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Override
    public ConsentResponse createConsent(String patientId, ConsentRequest request) {
        if (!patientRepository.existsById(patientId)) {
            throw new RuntimeException("Patient not found with ID: " + patientId);
        }

        Consent consent = new Consent();
        consent.setPatientId(patientId);
        consent.setConsentType(request.getConsentType());
        consent.setGranted(request.getGranted());
        consent.setWitnessedBy(request.getWitnessedBy());
        consent.setDocumentPath(request.getDocumentPath());
        consent.setStatus("ACTIVE");
        consent.setSignedAt(LocalDateTime.now());

        Consent saved = consentRepository.save(consent);
        return mapToResponse(saved);
    }

    @Override
    public List<ConsentResponse> getConsents(String patientId) {
        return consentRepository.findByPatientId(patientId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ConsentResponse withdrawConsent(Long consentId) {
        Consent consent = consentRepository.findById(consentId)
                .orElseThrow(() -> new RuntimeException("Consent record not found"));
        consent.setStatus("WITHDRAWN");
        consent.setWithdrawnAt(LocalDateTime.now());
        Consent updated = consentRepository.save(consent);
        return mapToResponse(updated);
    }

    @Override
    public boolean hasActiveConsent(String patientId, String consentType) {
        return consentRepository.findByPatientIdAndStatus(patientId, "ACTIVE")
                .stream()
                .anyMatch(c -> c.getConsentType().equalsIgnoreCase(consentType) && c.getGranted());
    }

    @Override
    public List<ConsentResponse> getAllConsents() {
        return consentRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ConsentResponse updateConsentType(Long consentId, String consentType) {
        Consent consent = consentRepository.findById(consentId)
                .orElseThrow(() -> new RuntimeException("Consent record not found"));

        if (!"ACTIVE".equals(consent.getStatus())) {
            throw new RuntimeException("Only active consent records can be updated");
        }

        consent.setConsentType(consentType);
        Consent updated = consentRepository.save(consent);
        return mapToResponse(updated);
    }

    @Override
    public void deleteConsent(Long consentId, String patientId) {
        Consent consent = consentRepository.findById(consentId)
                .orElseThrow(() -> new RuntimeException("Consent record not found"));

        if (!consent.getPatientId().equals(patientId)) {
            throw new RuntimeException("This consent record does not belong to the specified patient");
        }

        consentRepository.delete(consent);
    }

    private ConsentResponse mapToResponse(Consent consent) {
        ConsentResponse response = new ConsentResponse();
        response.setId(consent.getId());
        response.setPatientId(consent.getPatientId());
        response.setConsentType(consent.getConsentType());
        response.setGranted(consent.getGranted());
        response.setWitnessedBy(consent.getWitnessedBy());
        response.setDocumentPath(consent.getDocumentPath());
        response.setStatus(consent.getStatus());
        response.setSignedAt(consent.getSignedAt());
        response.setWithdrawnAt(consent.getWithdrawnAt());

        patientRepository.findById(consent.getPatientId())
                .ifPresent(p -> response.setPatientName(p.getFirstName() + " " + p.getLastName()));

        return response;
    }
}