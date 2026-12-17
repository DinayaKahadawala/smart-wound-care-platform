package com.globecare.smart_wound_care_backend.visit.controller;

import com.globecare.smart_wound_care_backend.visit.dto.QueueEntryRequest;
import com.globecare.smart_wound_care_backend.visit.dto.QueueEntryResponse;
import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;
import com.globecare.smart_wound_care_backend.visit.service.QueueEntryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/queue")
public class QueueEntryController {

    private final QueueEntryService queueEntryService;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public QueueEntryController(
            QueueEntryService queueEntryService
    ) {
        this.queueEntryService = queueEntryService;
    }


    // =====================================================
    // SA-07 + SA-08
    // PATIENT CHECK-IN + QUEUE TOKEN GENERATION
    // =====================================================

    /**
     * Check in an arrived patient and
     * automatically generate queue details.
     */
    @PostMapping("/check-in")
    public ResponseEntity<QueueEntryResponse> checkInPatient(
            @Valid @RequestBody QueueEntryRequest request
    ) {

        QueueEntryResponse response =
                queueEntryService.checkInPatient(request);

        return new ResponseEntity<>(
                response,
                HttpStatus.CREATED
        );
    }


    // =====================================================
    // SA-09
    // VIEW WAITING QUEUE
    // =====================================================

    /**
     * Retrieve all patients who are
     * currently waiting in the queue.
     */
    @GetMapping("/waiting")
    public ResponseEntity<List<QueueEntryResponse>>
    getWaitingQueue() {

        List<QueueEntryResponse> response =
                queueEntryService.getWaitingQueue();

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-10
    // VIEW SKIPPED PATIENTS
    // =====================================================

    /**
     * Retrieve patients who were skipped.
     *
     * These patients can later be returned
     * to the active waiting queue.
     */
    @GetMapping("/skipped")
    public ResponseEntity<List<QueueEntryResponse>>
    getSkippedQueue() {

        List<QueueEntryResponse> response =
                queueEntryService.getSkippedQueue();

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // DASHBOARD
    // GET COMPLETED CONSULTATIONS FOR TODAY
    // =====================================================

    /**
     * Retrieve all queue entries that were
     * completed today.
     *
     * Used by the EP03 dashboard to calculate
     * the "Completed Today" summary card.
     */
    @GetMapping("/completed-today")
    public ResponseEntity<List<QueueEntryResponse>>
    getCompletedToday() {

        List<QueueEntryResponse> response =
                queueEntryService.getCompletedToday();

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-11
    // REMOVE PATIENT FROM ACTIVE QUEUE
    // =====================================================

    /**
     * Removes a patient from the active operational queue.
     *
     * The queue record is not physically deleted.
     * Its status is changed to REMOVED so the history
     * remains available in the database.
     *
     * Removal is allowed while the patient is:
     *
     * WAITING
     * CALLED
     * SKIPPED
     *
     * A patient already in consultation or in a final
     * queue state cannot be removed through this action.
     */
    @PutMapping("/{queueEntryId}/remove")
    public ResponseEntity<QueueEntryResponse>
    removePatientFromActiveQueue(
            @PathVariable Long queueEntryId
    ) {

        QueueEntryResponse response =
                queueEntryService
                        .removePatientFromActiveQueue(
                                queueEntryId
                        );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-10 + SA-13 + SA-14
    // UPDATE QUEUE STATUS
    // =====================================================

    /**
     * Update the current status of a queue entry.
     *
     * Examples:
     *
     * WAITING -> CALLED
     * WAITING -> SKIPPED
     * WAITING -> NO_SHOW
     * WAITING -> REMOVED
     * SKIPPED -> WAITING
     * SKIPPED -> REMOVED
     * CALLED -> IN_CONSULTATION
     * CALLED -> REMOVED
     * IN_CONSULTATION -> COMPLETED
     */
    @PutMapping("/{queueEntryId}/status")
    public ResponseEntity<QueueEntryResponse> updateQueueStatus(
            @PathVariable Long queueEntryId,
            @RequestParam QueueEntry.QueueStatus status
    ) {

        QueueEntryResponse response =
                queueEntryService.updateQueueStatus(
                        queueEntryId,
                        status
                );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // PATIENT PORTAL (EP02)
    // GET A PATIENT'S OWN QUEUE HISTORY / TODAY'S TOKEN
    // =====================================================

    /**
     * Retrieve a patient's own queue entries (their check-in
     * history and, if they've checked in today, today's queue
     * token number).
     *
     * Staff can look up any patient; a patient token can only look up
     * its own queue history.
     */
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<QueueEntryResponse>>
    getQueueEntriesByPatientId(
            @PathVariable String patientId
    ) {

        return ResponseEntity.ok(
                queueEntryService.getQueueEntriesByPatientId(
                        patientId
                )
        );
    }


    // =====================================================
    // SA-12
    // DOCTOR ACTIVE QUEUE
    // =====================================================

    /**
     * Doctor views their active patients.
     *
     * The service currently returns:
     *
     * WAITING
     * CALLED
     * IN_CONSULTATION
     */
    @GetMapping("/doctor/{doctorId}/waiting")
    public ResponseEntity<List<QueueEntryResponse>>
    getWaitingQueueForDoctor(
            @PathVariable String doctorId
    ) {

        return ResponseEntity.ok(
                queueEntryService.getWaitingQueueForDoctor(
                        doctorId
                )
        );
    }
}