package com.globecare.smart_wound_care_backend.visit.service;

import com.globecare.smart_wound_care_backend.visit.dto.PatientVisitRequest;
import com.globecare.smart_wound_care_backend.visit.dto.PatientVisitResponse;
import com.globecare.smart_wound_care_backend.visit.entity.PatientVisit;
import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;
import com.globecare.smart_wound_care_backend.visit.repository.PatientVisitRepository;
import com.globecare.smart_wound_care_backend.visit.repository.QueueEntryRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class PatientVisitService {

    private final PatientVisitRepository patientVisitRepository;
    private final QueueEntryRepository queueEntryRepository;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public PatientVisitService(
            PatientVisitRepository patientVisitRepository,
            QueueEntryRepository queueEntryRepository
    ) {
        this.patientVisitRepository = patientVisitRepository;
        this.queueEntryRepository = queueEntryRepository;
    }


    // =====================================================
    // SA-15
    // RECORD PATIENT VISIT DETAILS
    // =====================================================

    /**
     * Records relevant operational details for a patient's visit.
     *
     * The patient, doctor and appointment information is obtained
     * from the existing queue entry instead of trusting values
     * supplied by the frontend.
     */
    public PatientVisitResponse recordVisitDetails(
            PatientVisitRequest request
    ) {

        // =================================================
        // FIND QUEUE ENTRY
        // =================================================

        QueueEntry queueEntry =
                queueEntryRepository
                        .findById(request.getQueueEntryId())
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "Queue entry not found"
                                )
                        );


        // =================================================
        // VALIDATE CONSULTATION STATUS
        // =================================================

        if (
                queueEntry.getStatus()
                        != QueueEntry.QueueStatus.IN_CONSULTATION
                        &&
                        queueEntry.getStatus()
                                != QueueEntry.QueueStatus.COMPLETED
        ) {

            throw new IllegalArgumentException(
                    "Visit details can only be recorded for a consultation that is in progress or completed"
            );
        }


        // =================================================
        // VALIDATE APPOINTMENT REFERENCE
        // =================================================

        if (queueEntry.getAppointmentId() == null) {

            throw new IllegalArgumentException(
                    "Queue entry is not linked to an appointment"
            );
        }


        // =================================================
        // PREVENT DUPLICATE VISIT RECORD
        // =================================================

        if (
                patientVisitRepository
                        .findByQueueEntryId(queueEntry.getId())
                        .isPresent()
        ) {

            throw new IllegalArgumentException(
                    "Visit details have already been recorded for this queue entry"
            );
        }


        // =================================================
        // CREATE PATIENT VISIT
        // =================================================

        PatientVisit patientVisit =
                new PatientVisit();

        patientVisit.setBranchId(
                queueEntry.getBranchId()
        );

        patientVisit.setQueueEntryId(
                queueEntry.getId()
        );

        patientVisit.setAppointmentId(
                queueEntry.getAppointmentId()
        );

        patientVisit.setPatientId(
                queueEntry.getPatientId()
        );

        patientVisit.setDoctorId(
                queueEntry.getDoctorId()
        );

        patientVisit.setVisitDate(
                LocalDate.now()
        );

        patientVisit.setVisitNotes(
                request.getVisitNotes().trim()
        );

        patientVisit.setFollowUpRequired(
                request.getFollowUpRequired()
        );

        /*
         * A newly recorded visit has not had its
         * follow-up appointment scheduled yet.
         */
        patientVisit.setFollowUpScheduled(false);


        // =================================================
        // SAVE VISIT
        // =================================================

        PatientVisit savedVisit =
                patientVisitRepository.save(
                        patientVisit
                );

        return mapToResponse(savedVisit);
    }


    // =====================================================
    // GET VISIT BY QUEUE ENTRY
    // =====================================================

    public PatientVisitResponse getVisitByQueueEntryId(
            Long queueEntryId
    ) {

        PatientVisit patientVisit =
                patientVisitRepository
                        .findByQueueEntryId(queueEntryId)
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "Visit record not found"
                                )
                        );

        return mapToResponse(patientVisit);
    }


    // =====================================================
    // SA-16
    // GET PENDING FOLLOW-UP VISITS
    // =====================================================

    /**
     * Returns only visits where a follow-up was requested
     * and has not yet been scheduled.
     */
    public List<PatientVisitResponse> getVisitsRequiringFollowUp() {

        return patientVisitRepository
                .findByFollowUpRequiredTrueAndFollowUpScheduledFalseOrderByVisitDateDesc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // SA-16
    // MARK FOLLOW-UP AS SCHEDULED
    // =====================================================

    /**
     * Marks a visit's required follow-up as scheduled.
     *
     * This preserves followUpRequired = true for history,
     * while preventing the same visit from appearing again
     * in the pending follow-up list.
     */
    public PatientVisitResponse markFollowUpAsScheduled(
            Long visitId
    ) {

        PatientVisit patientVisit =
                patientVisitRepository
                        .findById(visitId)
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "Visit record not found"
                                )
                        );


        // =================================================
        // VALIDATE FOLLOW-UP REQUIREMENT
        // =================================================

        if (!Boolean.TRUE.equals(
                patientVisit.getFollowUpRequired()
        )) {

            throw new IllegalArgumentException(
                    "This visit does not require a follow-up appointment"
            );
        }


        // =================================================
        // PREVENT DUPLICATE PROCESSING
        // =================================================

        if (Boolean.TRUE.equals(
                patientVisit.getFollowUpScheduled()
        )) {

            throw new IllegalArgumentException(
                    "Follow-up appointment has already been scheduled for this visit"
            );
        }


        // =================================================
        // MARK AS SCHEDULED
        // =================================================

        patientVisit.setFollowUpScheduled(true);

        PatientVisit updatedVisit =
                patientVisitRepository.save(
                        patientVisit
                );

        return mapToResponse(updatedVisit);
    }


    // =====================================================
    // ENTITY -> RESPONSE DTO
    // =====================================================

    private PatientVisitResponse mapToResponse(
            PatientVisit patientVisit
    ) {

        PatientVisitResponse response =
                new PatientVisitResponse();

        response.setId(
                patientVisit.getId()
        );

        response.setBranchId(
                patientVisit.getBranchId()
        );

        response.setQueueEntryId(
                patientVisit.getQueueEntryId()
        );

        response.setAppointmentId(
                patientVisit.getAppointmentId()
        );

        response.setPatientId(
                patientVisit.getPatientId()
        );

        response.setDoctorId(
                patientVisit.getDoctorId()
        );

        response.setVisitDate(
                patientVisit.getVisitDate()
        );

        response.setVisitNotes(
                patientVisit.getVisitNotes()
        );

        response.setFollowUpRequired(
                patientVisit.getFollowUpRequired()
        );

        response.setCreatedAt(
                patientVisit.getCreatedAt()
        );

        response.setUpdatedAt(
                patientVisit.getUpdatedAt()
        );

        return response;
    }
}