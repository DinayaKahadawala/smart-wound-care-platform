package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.ConsultationRecordRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ConsultationRecordResponse;
import com.globecare.smart_wound_care_backend.patient.entity.ConsultationRecord;
import com.globecare.smart_wound_care_backend.patient.repository.ConsultationRecordRepository;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ConsultationRecordServiceImpl implements ConsultationRecordService {

    @Autowired
    private ConsultationRecordRepository consultationRecordRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Override
    public ConsultationRecordResponse createRecord(String patientId, ConsultationRecordRequest request) {
        if (!patientRepository.existsById(patientId)) {
            throw new RuntimeException("Patient not found with ID: " + patientId);
        }

        ConsultationRecord record = new ConsultationRecord();
        record.setPatientId(patientId);
        record.setConsultationDate(request.getConsultationDate());
        record.setDoctorName(request.getDoctorName());
        record.setClinicalObservations(request.getClinicalObservations());
        record.setDiagnosis(request.getDiagnosis());
        record.setTreatmentNotes(request.getTreatmentNotes());
        record.setTreatmentPlan(request.getTreatmentPlan());
        record.setIsArchived(false);
        record.setCreatedAt(LocalDateTime.now());

        ConsultationRecord saved = consultationRecordRepository.save(record);
        return mapToResponse(saved);
    }

    @Override
    public List<ConsultationRecordResponse> getRecords(String patientId) {
        return consultationRecordRepository.findByPatientIdOrderByConsultationDateDesc(patientId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ConsultationRecordResponse updateRecord(Long recordId, ConsultationRecordRequest request) {
        ConsultationRecord record = consultationRecordRepository.findById(recordId)
                .orElseThrow(() -> new RuntimeException("Consultation record not found"));

        if (Boolean.TRUE.equals(record.getIsArchived())) {
            throw new RuntimeException("Cannot edit an archived consultation record");
        }

        record.setConsultationDate(request.getConsultationDate());
        record.setDoctorName(request.getDoctorName());
        record.setClinicalObservations(request.getClinicalObservations());
        record.setDiagnosis(request.getDiagnosis());
        record.setTreatmentNotes(request.getTreatmentNotes());
        record.setTreatmentPlan(request.getTreatmentPlan());

        ConsultationRecord updated = consultationRecordRepository.save(record);
        return mapToResponse(updated);
    }

    @Override
    public ConsultationRecordResponse archiveRecord(Long recordId) {
        ConsultationRecord record = consultationRecordRepository.findById(recordId)
                .orElseThrow(() -> new RuntimeException("Consultation record not found"));
        record.setIsArchived(true);
        ConsultationRecord updated = consultationRecordRepository.save(record);
        return mapToResponse(updated);
    }

    private ConsultationRecordResponse mapToResponse(ConsultationRecord record) {
        ConsultationRecordResponse response = new ConsultationRecordResponse();
        response.setId(record.getId());
        response.setPatientId(record.getPatientId());
        response.setConsultationDate(record.getConsultationDate());
        response.setDoctorName(record.getDoctorName());
        response.setClinicalObservations(record.getClinicalObservations());
        response.setDiagnosis(record.getDiagnosis());
        response.setTreatmentNotes(record.getTreatmentNotes());
        response.setTreatmentPlan(record.getTreatmentPlan());
        response.setIsArchived(record.getIsArchived());
        response.setCreatedAt(record.getCreatedAt());
        return response;
    }
}