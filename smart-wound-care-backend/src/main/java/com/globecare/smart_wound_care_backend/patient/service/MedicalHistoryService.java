package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistoryRequest;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistoryResponse;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistorySummaryResponse;

import java.util.List;

public interface MedicalHistoryService {
    MedicalHistoryResponse addRecord(String patientId, MedicalHistoryRequest request);
    List<MedicalHistoryResponse> getHistory(String patientId);
    MedicalHistoryResponse getLatest(String patientId);
    List<MedicalHistorySummaryResponse> getAllSummaries();
    void deleteRecord(Long recordId);
}