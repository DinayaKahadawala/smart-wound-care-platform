package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.PatientRegisterRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientResponse;
import com.globecare.smart_wound_care_backend.patient.dto.PatientUpdateRequest;
import com.globecare.smart_wound_care_backend.patient.entity.Patient;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PatientServiceImpl implements PatientService {

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private PatientAccountService patientAccountService;

    @Override
    public PatientResponse registerPatient(PatientRegisterRequest request) {

        patientRepository.findByContactNumberAndFirstNameIgnoreCaseAndLastNameIgnoreCase(
                request.getContactNumber(), request.getFirstName(), request.getLastName()
        ).ifPresent(p -> {
            throw new RuntimeException("A patient with the same name and contact number already exists");
        });

        // Old-format NICs (791234567V) are stored upper-case. The same person can be
        // written in either format, so the duplicate check also tries the other form.
        String nic = request.getNic().trim().toUpperCase();
        if (patientRepository.existsByNic(nic) || existsByAlternateNic(nic)) {
            throw new RuntimeException("A patient with this NIC is already registered");
        }

        Patient patient = new Patient();
        patient.setPatientId(generatePatientId());
        patient.setFirstName(request.getFirstName());
        patient.setLastName(request.getLastName());
        patient.setNic(nic);
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setGender(request.getGender());
        patient.setAddress(request.getAddress());
        patient.setContactNumber(request.getContactNumber());
        patient.setDiabeticStatus(request.getDiabeticStatus());
        patient.setEmergencyContactName(request.getEmergencyContactName());
        patient.setEmergencyContactNumber(request.getEmergencyContactNumber());
        patient.setEmergencyContactRelation(request.getEmergencyContactRelation());
        patient.setIsActive(true);
        patient.setCreatedAt(LocalDateTime.now());
        patient.setUpdatedAt(LocalDateTime.now());

        Patient saved = patientRepository.save(patient);
        String accessCode = patientAccountService.createAccountForNewPatient(saved.getPatientId());

        PatientResponse response = mapToResponse(saved);
        response.setPortalAccessCode(accessCode);
        return response;
    }

    @Override
    public List<PatientResponse> searchPatients(String keyword) {
        return patientRepository.searchPatients(keyword)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public PatientResponse getPatientById(String patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found with ID: " + patientId));
        return mapToResponse(patient);
    }

    @Override
    public PatientResponse updatePatient(String patientId, PatientUpdateRequest request) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found with ID: " + patientId));

        if (request.getAddress() != null) patient.setAddress(request.getAddress());
        if (request.getContactNumber() != null) patient.setContactNumber(request.getContactNumber());
        if (request.getEmergencyContactName() != null) patient.setEmergencyContactName(request.getEmergencyContactName());
        if (request.getEmergencyContactNumber() != null) patient.setEmergencyContactNumber(request.getEmergencyContactNumber());
        if (request.getEmergencyContactRelation() != null) patient.setEmergencyContactRelation(request.getEmergencyContactRelation());
        if (request.getDiabeticStatus() != null) patient.setDiabeticStatus(request.getDiabeticStatus());

        patient.setUpdatedAt(LocalDateTime.now());

        Patient updated = patientRepository.save(patient);
        return mapToResponse(updated);
    }

    @Override
    public List<PatientResponse> getAllActivePatients() {
        return patientRepository.findByIsActiveTrue()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<PatientResponse> getArchivedPatients() {
        return patientRepository.findByIsActiveFalse()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public PatientResponse archivePatient(String patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found with ID: " + patientId));
        patient.setIsActive(false);
        patient.setUpdatedAt(LocalDateTime.now());
        Patient updated = patientRepository.save(patient);
        return mapToResponse(updated);
    }

    @Override
    public PatientResponse reactivatePatient(String patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found with ID: " + patientId));
        patient.setIsActive(true);
        patient.setUpdatedAt(LocalDateTime.now());
        Patient updated = patientRepository.save(patient);
        return mapToResponse(updated);
    }

    private String generatePatientId() {
        long count = patientRepository.count() + 1;
        int year = Year.now().getValue();
        return String.format("PT-%d-%04d", year, count);
    }

    private PatientResponse mapToResponse(Patient patient) {
        PatientResponse response = new PatientResponse();
        response.setPatientId(patient.getPatientId());
        response.setFirstName(patient.getFirstName());
        response.setLastName(patient.getLastName());
        response.setNic(patient.getNic());
        response.setDateOfBirth(patient.getDateOfBirth());
        response.setGender(patient.getGender());
        response.setAddress(patient.getAddress());
        response.setContactNumber(patient.getContactNumber());
        response.setDiabeticStatus(patient.getDiabeticStatus());
        response.setEmergencyContactName(patient.getEmergencyContactName());
        response.setEmergencyContactNumber(patient.getEmergencyContactNumber());
        response.setEmergencyContactRelation(patient.getEmergencyContactRelation());
        response.setIsActive(patient.getIsActive());
        response.setCreatedAt(patient.getCreatedAt());
        return response;
    }

    /**
     * Old NIC and New NIC
     * Returns whether the other-format twin of this NIC is already registered.
     */
    private boolean existsByAlternateNic(String nic) {
        if (nic.matches("^[0-9]{9}[VX]$")) {
            String d = nic.substring(0, 9);
            return patientRepository.existsByNic("19" + d.substring(0, 5) + "0" + d.substring(5));
        }
        if (nic.matches("^19[0-9]{10}$") && nic.charAt(7) == '0') {
            String old = nic.substring(2, 7) + nic.substring(8);
            return patientRepository.existsByNic(old + "V") || patientRepository.existsByNic(old + "X");
        }
        return false;
    }
}