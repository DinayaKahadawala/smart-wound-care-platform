package com.globecare.smart_wound_care_backend.visit.controller;

import com.globecare.smart_wound_care_backend.visit.dto.PatientVisitRequest;
import com.globecare.smart_wound_care_backend.visit.dto.PatientVisitResponse;
import com.globecare.smart_wound_care_backend.visit.service.PatientVisitService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/visits")
public class PatientVisitController {

    private final PatientVisitService patientVisitService;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public PatientVisitController(
            PatientVisitService patientVisitService
    ) {
        this.patientVisitService = patientVisitService;
    }


    // =====================================================
    // SA-15
    // RECORD PATIENT VISIT DETAILS
    // =====================================================

    @PostMapping
    public ResponseEntity<PatientVisitResponse> recordVisitDetails(
            @Valid @RequestBody PatientVisitRequest request
    ) {

        PatientVisitResponse response =
                patientVisitService.recordVisitDetails(request);

        return new ResponseEntity<>(
                response,
                HttpStatus.CREATED
        );
    }


    // =====================================================
    // GET VISIT DETAILS BY QUEUE ENTRY
    // =====================================================

    @GetMapping("/queue/{queueEntryId}")
    public ResponseEntity<PatientVisitResponse>
    getVisitByQueueEntryId(
            @PathVariable Long queueEntryId
    ) {

        PatientVisitResponse response =
                patientVisitService
                        .getVisitByQueueEntryId(queueEntryId);

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-16
    // GET PENDING FOLLOW-UP VISITS
    // =====================================================

    @GetMapping("/follow-up-required")
    public ResponseEntity<List<PatientVisitResponse>>
    getVisitsRequiringFollowUp() {

        List<PatientVisitResponse> response =
                patientVisitService
                        .getVisitsRequiringFollowUp();

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-16
    // MARK FOLLOW-UP AS SCHEDULED
    // =====================================================

    @PutMapping("/{visitId}/follow-up-scheduled")
    public ResponseEntity<PatientVisitResponse>
    markFollowUpAsScheduled(
            @PathVariable Long visitId
    ) {

        PatientVisitResponse response =
                patientVisitService
                        .markFollowUpAsScheduled(visitId);

        return ResponseEntity.ok(response);
    }
}