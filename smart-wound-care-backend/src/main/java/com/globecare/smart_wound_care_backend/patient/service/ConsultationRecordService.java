package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.ConsultationRecordRequest;
import com.globecare.smart_wound_care_backend.patient.dto.ConsultationRecordResponse;

import java.util.List;

public interface ConsultationRecordService {
    ConsultationRecordResponse createRecord(String patientId, ConsultationRecordRequest request);

    List<ConsultationRecordResponse> getRecords(String patientId);

    ConsultationRecordResponse updateRecord(Long recordId, ConsultationRecordRequest request);

    ConsultationRecordResponse archiveRecord(Long recordId);
}