package com.globecare.smart_wound_care_backend.patient.controller;

import com.globecare.smart_wound_care_backend.common.dto.ApiResponse;
import com.globecare.smart_wound_care_backend.patient.dto.MedicalHistorySummaryResponse;
import com.globecare.smart_wound_care_backend.patient.service.MedicalHistoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/medical-history")
public class MedicalHistorySummaryController {

    @Autowired
    private MedicalHistoryService medicalHistoryService;

    @GetMapping("/summary")
    public ApiResponse<List<MedicalHistorySummaryResponse>> getAllSummaries() {
        return ApiResponse.success("Medical history summaries retrieved", medicalHistoryService.getAllSummaries());
    }
}