package com.globecare.smart_wound_care_backend.visit.service;

import com.globecare.smart_wound_care_backend.visit.dto.QueueEntryRequest;
import com.globecare.smart_wound_care_backend.visit.dto.QueueEntryResponse;
import com.globecare.smart_wound_care_backend.visit.entity.Appointment;
import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;
import com.globecare.smart_wound_care_backend.visit.repository.AppointmentRepository;
import com.globecare.smart_wound_care_backend.visit.repository.QueueEntryRepository;
import com.globecare.smart_wound_care_backend.patient.service.FollowUpService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class QueueEntryService {

    // Repository for queue records
    private final QueueEntryRepository queueEntryRepository;

    // Repository for appointment validation
    private final AppointmentRepository appointmentRepository;

    // Service for patient notifications (SA-19)
    private final NotificationService notificationService;

    // EP02 integration: closes the loop when a follow-up appointment finishes
    private final FollowUpService followUpService;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public QueueEntryService(
            QueueEntryRepository queueEntryRepository,
            AppointmentRepository appointmentRepository,
            NotificationService notificationService,
            FollowUpService followUpService
    ) {
        this.queueEntryRepository = queueEntryRepository;
        this.appointmentRepository = appointmentRepository;
        this.notificationService = notificationService;
        this.followUpService = followUpService;
    }


    // =====================================================
    // SA-07 + SA-08
    // PATIENT CHECK-IN + QUEUE TOKEN GENERATION
    // =====================================================

    public QueueEntryResponse checkInPatient(
            QueueEntryRequest request
    ) {

        // If an appointment ID is provided,
        // validate the appointment before check-in
        if (request.getAppointmentId() != null) {

            Appointment appointment =
                    appointmentRepository
                            .findById(request.getAppointmentId())
                            .orElseThrow(
                                    () -> new IllegalArgumentException(
                                            "Appointment not found"
                                    )
                            );


            // Make sure the appointment belongs to the entered patient
            if (!appointment.getPatientId()
                    .equals(request.getPatientId())) {

                throw new IllegalArgumentException(
                        "Appointment does not belong to this patient"
                );
            }


            // Make sure the appointment belongs to the selected doctor
            if (!appointment.getDoctorId()
                    .equals(request.getDoctorId())) {

                throw new IllegalArgumentException(
                        "Appointment does not belong to this doctor"
                );
            }


            // Patient can only check in on the appointment date
            if (!appointment.getAppointmentDate()
                    .equals(LocalDate.now())) {

                throw new IllegalArgumentException(
                        "Patient can only check in on the appointment date"
                );
            }


            // Cancelled appointments cannot be checked in
            if (appointment.getStatus()
                    == Appointment.AppointmentStatus.CANCELLED) {

                throw new IllegalArgumentException(
                        "Cancelled appointment cannot be checked in"
                );
            }


            // Completed appointments cannot be checked in
            if (appointment.getStatus()
                    == Appointment.AppointmentStatus.COMPLETED) {

                throw new IllegalArgumentException(
                        "Completed appointment cannot be checked in"
                );
            }


            // No-show appointments cannot be checked in
            if (appointment.getStatus()
                    == Appointment.AppointmentStatus.NO_SHOW) {

                throw new IllegalArgumentException(
                        "No-show appointment cannot be checked in"
                );
            }
        }


        // =================================================
        // DAILY QUEUE POSITION
        // =================================================

        LocalDateTime startOfDay =
                LocalDate.now()
                        .atStartOfDay();

        LocalDateTime endOfDay =
                LocalDate.now()
                        .plusDays(1)
                        .atStartOfDay()
                        .minusNanos(1);


        int nextQueuePosition =
                queueEntryRepository
                        .findTopByDoctorIdAndCheckedInAtBetweenOrderByQueuePositionDesc(
                                request.getDoctorId(),
                                startOfDay,
                                endOfDay
                        )
                        .map(
                                previousEntry ->
                                        previousEntry.getQueuePosition() + 1
                        )
                        .orElse(1);


        // =================================================
        // QUEUE TOKEN
        // =================================================

        String queueToken =
                String.format(
                        "Q%03d",
                        nextQueuePosition
                );


        // =================================================
        // CREATE QUEUE ENTRY
        // =================================================

        QueueEntry queueEntry =
                new QueueEntry();

        // Pilot branch
        queueEntry.setBranchId("GAL001");

        queueEntry.setPatientId(
                request.getPatientId()
        );

        queueEntry.setDoctorId(
                request.getDoctorId()
        );

        queueEntry.setAppointmentId(
                request.getAppointmentId()
        );

        queueEntry.setQueueToken(
                queueToken
        );

        queueEntry.setQueuePosition(
                nextQueuePosition
        );


        // Default priority is NORMAL
        if (request.getPriority() == null) {

            queueEntry.setPriority(
                    QueueEntry.QueuePriority.NORMAL
            );

        } else {

            queueEntry.setPriority(
                    request.getPriority()
            );
        }


        // New check-in always starts as WAITING
        queueEntry.setStatus(
                QueueEntry.QueueStatus.WAITING
        );


        // Store arrival time
        queueEntry.setCheckedInAt(
                LocalDateTime.now()
        );


        // Save queue entry
        QueueEntry savedEntry =
                queueEntryRepository.save(
                        queueEntry
                );


        // =================================================
        // SA-19 - QUEUE CHECK-IN NOTIFICATION
        // =================================================

        String checkInMessage =
                "You have joined the waiting queue. Your queue token is "
                        + savedEntry.getQueueToken()
                        + " and your queue position is "
                        + savedEntry.getQueuePosition()
                        + ".";

        notificationService.createQueueNotification(
                savedEntry,
                checkInMessage
        );


        return mapToResponse(savedEntry);
    }


    // =====================================================
    // SA-09
    // RECEPTIONIST VIEWS TODAY'S WAITING QUEUE
    //
    // URGENT patients are displayed before NORMAL patients.
    // Patients with the same priority remain ordered by
    // their check-in time.
    // Previous-day waiting records remain in the database
    // but are not displayed in today's operational queue.
    // =====================================================

    public List<QueueEntryResponse> getWaitingQueue() {

        // Start of today: 00:00
        LocalDateTime startOfDay =
                LocalDate.now()
                        .atStartOfDay();

        // Start of tomorrow: 00:00
        LocalDateTime endOfDay =
                LocalDate.now()
                        .plusDays(1)
                        .atStartOfDay();


        return queueEntryRepository
                .findByStatusAndCheckedInAtBetweenOrderByPriorityDescCheckedInAtAsc(
                        QueueEntry.QueueStatus.WAITING,
                        startOfDay,
                        endOfDay
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // SA-10
    // RECEPTIONIST VIEWS SKIPPED PATIENTS
    // =====================================================

    public List<QueueEntryResponse> getSkippedQueue() {

        // Retrieve all queue entries currently marked SKIPPED
        return queueEntryRepository
                .findByStatus(
                        QueueEntry.QueueStatus.SKIPPED
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // DASHBOARD
    // GET COMPLETED CONSULTATIONS FOR TODAY
    // =====================================================

    /**
     * Retrieve queue entries that were completed today.
     *
     * This is used by the EP03 dashboard to calculate
     * the "Completed Today" summary card.
     */
    public List<QueueEntryResponse> getCompletedToday() {

        // Start of today: 00:00
        LocalDateTime startOfDay =
                LocalDate.now()
                        .atStartOfDay();

        // Start of tomorrow: 00:00
        //
        // Using tomorrow's start gives us a clean
        // range for all consultations completed today.
        LocalDateTime endOfDay =
                LocalDate.now()
                        .plusDays(1)
                        .atStartOfDay();


        // Retrieve COMPLETED queue entries
        // whose completedAt timestamp is within today
        return queueEntryRepository
                .findByStatusAndCompletedAtBetween(
                        QueueEntry.QueueStatus.COMPLETED,
                        startOfDay,
                        endOfDay
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // SA-11
    // REMOVE PATIENT FROM ACTIVE QUEUE
    // =====================================================

    /**
     * Removes a patient from the active operational queue
     * without deleting the queue record from the database.
     *
     * A patient may be removed while WAITING, CALLED or SKIPPED.
     * Once consultation has started, the patient cannot be removed
     * through this receptionist action.
     */
    public QueueEntryResponse removePatientFromActiveQueue(
            Long queueEntryId
    ) {

        QueueEntry queueEntry =
                queueEntryRepository
                        .findById(queueEntryId)
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "Queue entry not found"
                                )
                        );

        QueueEntry.QueueStatus currentStatus =
                queueEntry.getStatus();

        boolean canRemove =
                currentStatus == QueueEntry.QueueStatus.WAITING
                        || currentStatus == QueueEntry.QueueStatus.CALLED
                        || currentStatus == QueueEntry.QueueStatus.SKIPPED;

        if (!canRemove) {

            throw new IllegalArgumentException(
                    "Queue entry cannot be removed because its status is "
                            + currentStatus
            );
        }

        queueEntry.setStatus(
                QueueEntry.QueueStatus.REMOVED
        );

        QueueEntry removedEntry =
                queueEntryRepository.save(
                        queueEntry
                );

        return mapToResponse(removedEntry);
    }


    // =====================================================
    // SA-10 + SA-13 + SA-14
    // UPDATE QUEUE STATUS
    // =====================================================

    public QueueEntryResponse updateQueueStatus(
            Long queueEntryId,
            QueueEntry.QueueStatus newStatus
    ) {

        // Find existing queue entry
        QueueEntry queueEntry =
                queueEntryRepository
                        .findById(queueEntryId)
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "Queue entry not found"
                                )
                        );


        QueueEntry.QueueStatus currentStatus =
                queueEntry.getStatus();


        // Validate the requested status change
        validateStatusTransition(
                currentStatus,
                newStatus
        );


        // =================================================
        // TIMESTAMPS
        // =================================================

        // WAITING or SKIPPED -> CALLED
        if (newStatus == QueueEntry.QueueStatus.CALLED) {

            queueEntry.setCalledAt(
                    LocalDateTime.now()
            );
        }


        // CALLED -> IN_CONSULTATION
        if (
                newStatus
                        == QueueEntry.QueueStatus.IN_CONSULTATION
        ) {

            queueEntry.setConsultationStartedAt(
                    LocalDateTime.now()
            );
        }


        // IN_CONSULTATION -> COMPLETED
        if (
                newStatus
                        == QueueEntry.QueueStatus.COMPLETED
        ) {

            queueEntry.setCompletedAt(
                    LocalDateTime.now()
            );
        }

        // =================================================
        // PROPAGATE COMPLETION / NO-SHOW BACK TO THE APPOINTMENT
        // AND (IF LINKED) THE EP02 FOLLOW-UP RECORD
        // =================================================

        if (
                queueEntry.getAppointmentId() != null
                        && (newStatus == QueueEntry.QueueStatus.COMPLETED
                        || newStatus == QueueEntry.QueueStatus.NO_SHOW)
        ) {

            appointmentRepository.findById(queueEntry.getAppointmentId())
                    .ifPresent(appointment -> {

                        appointment.setStatus(
                                newStatus == QueueEntry.QueueStatus.COMPLETED
                                        ? Appointment.AppointmentStatus.COMPLETED
                                        : Appointment.AppointmentStatus.NO_SHOW
                        );

                        appointmentRepository.save(appointment);
                    });

            if (newStatus == QueueEntry.QueueStatus.COMPLETED) {
                followUpService.markCompletedByAppointmentId(queueEntry.getAppointmentId());
            } else {
                followUpService.markMissedByAppointmentId(queueEntry.getAppointmentId());
            }
        }


        // Update status
        queueEntry.setStatus(
                newStatus
        );


        // Save updated entry
        QueueEntry updatedEntry =
                queueEntryRepository.save(
                        queueEntry
                );


        // =================================================
        // SA-19 - PATIENT CALLED NOTIFICATION
        // =================================================

        if (newStatus == QueueEntry.QueueStatus.CALLED) {

            String calledMessage =
                    "Your queue token "
                            + updatedEntry.getQueueToken()
                            + " has been called. Please proceed to Doctor "
                            + updatedEntry.getDoctorId()
                            + ".";

            notificationService.createQueueNotification(
                    updatedEntry,
                    calledMessage
            );
        }


        return mapToResponse(updatedEntry);
    }


    // =====================================================
    // STATUS TRANSITION RULES
    // =====================================================

    private void validateStatusTransition(
            QueueEntry.QueueStatus currentStatus,
            QueueEntry.QueueStatus newStatus
    ) {

        // Prevent changing to the same status
        if (currentStatus == newStatus) {

            throw new IllegalArgumentException(
                    "Queue entry is already in "
                            + currentStatus
                            + " status"
            );
        }


        switch (currentStatus) {

            // =============================================
            // WAITING
            // =============================================
            case WAITING -> {

                // Allowed:
                // WAITING -> CALLED
                // WAITING -> SKIPPED
                // WAITING -> NO_SHOW
                // WAITING -> REMOVED
                if (
                        newStatus
                                != QueueEntry.QueueStatus.CALLED
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.SKIPPED
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.NO_SHOW
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.REMOVED
                ) {

                    throw new IllegalArgumentException(
                            "WAITING can only change to CALLED, SKIPPED, NO_SHOW or REMOVED"
                    );
                }
            }


            // =============================================
            // CALLED
            // =============================================
            case CALLED -> {

                // Allowed:
                // CALLED -> IN_CONSULTATION
                // CALLED -> SKIPPED
                // CALLED -> NO_SHOW
                // CALLED -> REMOVED
                if (
                        newStatus
                                != QueueEntry.QueueStatus.IN_CONSULTATION
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.SKIPPED
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.NO_SHOW
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.REMOVED
                ) {

                    throw new IllegalArgumentException(
                            "CALLED can only change to IN_CONSULTATION, SKIPPED, NO_SHOW or REMOVED"
                    );
                }
            }


            // =============================================
            // IN CONSULTATION
            // =============================================
            case IN_CONSULTATION -> {

                // Allowed:
                // IN_CONSULTATION -> COMPLETED
                if (
                        newStatus
                                != QueueEntry.QueueStatus.COMPLETED
                ) {

                    throw new IllegalArgumentException(
                            "IN_CONSULTATION can only change to COMPLETED"
                    );
                }
            }


            // =============================================
            // SKIPPED
            // =============================================
            case SKIPPED -> {

                /*
                 * A skipped patient may return
                 * and be placed back into the waiting queue.
                 *
                 * Allowed:
                 * SKIPPED -> WAITING
                 * SKIPPED -> NO_SHOW
                 * SKIPPED -> REMOVED
                 */
                if (
                        newStatus
                                != QueueEntry.QueueStatus.WAITING
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.NO_SHOW
                                &&
                                newStatus
                                        != QueueEntry.QueueStatus.REMOVED
                ) {

                    throw new IllegalArgumentException(
                            "SKIPPED can only change to WAITING, NO_SHOW or REMOVED"
                    );
                }
            }


            // =============================================
            // FINAL STATES
            // =============================================
            case COMPLETED,
                 NO_SHOW,
                 REMOVED ->

                    throw new IllegalArgumentException(
                            currentStatus
                                    + " is a final queue status and cannot be changed"
                    );
        }
    }


    // =====================================================
    // SA-12 + SA-13 + SA-14
    // DOCTOR VIEWS TODAY'S ACTIVE QUEUE
    // =====================================================

    public List<QueueEntryResponse> getWaitingQueueForDoctor(
            String doctorId
    ) {

        /*
         * Doctor Queue should display:
         *
         * WAITING
         * CALLED
         * IN_CONSULTATION
         *
         * COMPLETED, SKIPPED, NO_SHOW and REMOVED are not active
         * doctor queue records.
         */
        List<QueueEntry.QueueStatus> visibleStatuses =
                List.of(
                        QueueEntry.QueueStatus.WAITING,
                        QueueEntry.QueueStatus.CALLED,
                        QueueEntry.QueueStatus.IN_CONSULTATION
                );


        // Start of today: 00:00
        LocalDateTime startOfDay =
                LocalDate.now()
                        .atStartOfDay();

        // Start of tomorrow: 00:00
        LocalDateTime endOfDay =
                LocalDate.now()
                        .plusDays(1)
                        .atStartOfDay();


        /*
         * Retrieve only today's active queue entries
         * for the selected doctor.
         *
         * Previous-day records remain in the database
         * for historical purposes.
         */
        return queueEntryRepository
                .findByDoctorIdAndStatusInAndCheckedInAtBetween(
                        doctorId,
                        visibleStatuses,
                        startOfDay,
                        endOfDay
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // PATIENT PORTAL (EP02)
    // GET A PATIENT'S OWN QUEUE HISTORY / TODAY'S TOKEN
    // =====================================================

    /**
     * Retrieves every queue entry for a specific patient, most
     * recently checked-in first, so the Patient Portal can show
     * today's queue token number (if they've checked in today)
     * alongside their appointment details.
     */
    public List<QueueEntryResponse> getQueueEntriesByPatientId(
            String patientId
    ) {

        return queueEntryRepository
                .findByPatientId(patientId)
                .stream()
                .sorted(
                        (a, b) -> b.getCheckedInAt().compareTo(a.getCheckedInAt())
                )
                .map(this::mapToResponse)
                .toList();
    }


    // =====================================================
    // ENTITY -> RESPONSE DTO
    // =====================================================

    private QueueEntryResponse mapToResponse(
            QueueEntry queueEntry
    ) {

        QueueEntryResponse response =
                new QueueEntryResponse();


        response.setId(
                queueEntry.getId()
        );

        response.setBranchId(
                queueEntry.getBranchId()
        );

        response.setPatientId(
                queueEntry.getPatientId()
        );

        response.setDoctorId(
                queueEntry.getDoctorId()
        );

        response.setAppointmentId(
                queueEntry.getAppointmentId()
        );

        response.setQueueToken(
                queueEntry.getQueueToken()
        );

        response.setQueuePosition(
                queueEntry.getQueuePosition()
        );

        response.setStatus(
                queueEntry.getStatus()
        );

        response.setPriority(
                queueEntry.getPriority()
        );

        response.setCheckedInAt(
                queueEntry.getCheckedInAt()
        );

        response.setCalledAt(
                queueEntry.getCalledAt()
        );

        response.setConsultationStartedAt(
                queueEntry.getConsultationStartedAt()
        );

        response.setCompletedAt(
                queueEntry.getCompletedAt()
        );

        response.setCreatedAt(
                queueEntry.getCreatedAt()
        );

        response.setUpdatedAt(
                queueEntry.getUpdatedAt()
        );


        return response;
    }
}