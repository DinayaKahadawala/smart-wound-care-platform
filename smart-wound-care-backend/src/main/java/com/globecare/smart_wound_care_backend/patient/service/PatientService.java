package com.globecare.smart_wound_care_backend.patient.service;

import com.globecare.smart_wound_care_backend.patient.dto.PatientRegisterRequest;
import com.globecare.smart_wound_care_backend.patient.dto.PatientResponse;
import com.globecare.smart_wound_care_backend.patient.dto.PatientUpdateRequest;

import java.util.List;

public interface PatientService {
    PatientResponse registerPatient(PatientRegisterRequest request);
    List<PatientResponse> searchPatients(String keyword);
    PatientResponse getPatientById(String patientId);
    PatientResponse updatePatient(String patientId, PatientUpdateRequest request);
    List<PatientResponse> getAllActivePatients();
    List<PatientResponse> getArchivedPatients();
    PatientResponse archivePatient(String patientId);
    PatientResponse reactivatePatient(String patientId);
}