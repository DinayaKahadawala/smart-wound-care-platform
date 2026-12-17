package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistoryRequest;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistoryResponse;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistorySummaryResponse;
import com.globecare.smart_wound_care_backend.patient.entity.MedicalHistory;
import com.globecare.smart_wound_care_backend.patient.entity.Patient;
import com.globecare.smart_wound_care_backend.patient.repository.MedicalHistoryRepository;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MedicalHistoryServiceImpl implements MedicalHistoryService {

    @Autowired
    private MedicalHistoryRepository medicalHistoryRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Override
    public MedicalHistoryResponse addRecord(String patientId, MedicalHistoryRequest request) {
        if (!patientRepository.existsById(patientId)) {
            throw new RuntimeException("Patient not found with ID: " + patientId);
        }

        MedicalHistory history = new MedicalHistory();
        history.setPatientId(patientId);
        history.setBloodType(request.getBloodType());
        history.setChronicDiseases(request.getChronicDiseases());
        history.setAllergies(request.getAllergies());
        history.setCurrentMedications(request.getCurrentMedications());
        history.setPreviousSurgeries(request.getPreviousSurgeries());
        history.setFamilyHistory(request.getFamilyHistory());
        history.setOtherNotes(request.getOtherNotes());
        history.setRecordedBy(request.getRecordedBy());
        history.setCreatedAt(LocalDateTime.now());

        MedicalHistory saved = medicalHistoryRepository.save(history);
        return mapToResponse(saved);
    }

    @Override
    public List<MedicalHistoryResponse> getHistory(String patientId) {
        return medicalHistoryRepository.findByPatientIdOrderByCreatedAtDesc(patientId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public MedicalHistoryResponse getLatest(String patientId) {
        List<MedicalHistory> records = medicalHistoryRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
        if (records.isEmpty()) {
            throw new RuntimeException("No medical history found for this patient");
        }
        return mapToResponse(records.get(0));
    }

    @Override
    public List<MedicalHistorySummaryResponse> getAllSummaries() {
        List<Patient> patients = patientRepository.findByIsActiveTrue();
        List<MedicalHistorySummaryResponse> result = new ArrayList<>();

        for (Patient p : patients) {
            List<MedicalHistory> records = medicalHistoryRepository.findByPatientIdOrderByCreatedAtDesc(p.getPatientId());

            MedicalHistorySummaryResponse dto = new MedicalHistorySummaryResponse();
            dto.setPatientId(p.getPatientId());
            dto.setPatientName(p.getFirstName() + " " + p.getLastName());

            if (!records.isEmpty()) {
                dto.setLastUpdated(records.get(0).getCreatedAt());
                dto.setRecordedBy(records.get(0).getRecordedBy());
            }

            result.add(dto);
        }

        return result;
    }

    private MedicalHistoryResponse mapToResponse(MedicalHistory history) {
        MedicalHistoryResponse response = new MedicalHistoryResponse();
        response.setId(history.getId());
        response.setPatientId(history.getPatientId());
        response.setBloodType(history.getBloodType());
        response.setChronicDiseases(history.getChronicDiseases());
        response.setAllergies(history.getAllergies());
        response.setCurrentMedications(history.getCurrentMedications());
        response.setPreviousSurgeries(history.getPreviousSurgeries());
        response.setFamilyHistory(history.getFamilyHistory());
        response.setOtherNotes(history.getOtherNotes());
        response.setRecordedBy(history.getRecordedBy());
        response.setCreatedAt(history.getCreatedAt());
        return response;
    }

    @Override
    public void deleteRecord(Long recordId) {
        if (!medicalHistoryRepository.existsById(recordId)) {
            throw new RuntimeException("Medical history record not found");
        }
        medicalHistoryRepository.deleteById(recordId);
    }
}