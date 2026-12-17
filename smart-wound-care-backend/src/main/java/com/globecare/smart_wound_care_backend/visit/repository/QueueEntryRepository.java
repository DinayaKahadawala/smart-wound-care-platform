package com.globecare.smart_wound_care_backend.visit.repository;

import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface QueueEntryRepository
        extends JpaRepository<QueueEntry, Long> {

    // =====================================================
    // BASIC QUEUE QUERIES
    // =====================================================

    /**
     * Find queue entries by patient.
     */
    List<QueueEntry> findByPatientId(
            String patientId
    );


    /**
     * Find all queue entries for a doctor.
     */
    List<QueueEntry> findByDoctorId(
            String doctorId
    );


    /**
     * Find queue entries by status.
     */
    List<QueueEntry> findByStatus(
            QueueEntry.QueueStatus status
    );


    // =====================================================
    // PRIORITY-BASED WAITING QUEUE
    // =====================================================

    /**
     * Find queue entries by status and order them by:
     *
     * 1. Priority - higher priority first
     * 2. Check-in time - earlier check-in first
     *
     * This method is kept for general queue retrieval.
     */
    List<QueueEntry> findByStatusOrderByPriorityDescCheckedInAtAsc(
            QueueEntry.QueueStatus status
    );


    // =====================================================
    // TODAY'S PRIORITY-BASED WAITING QUEUE
    // =====================================================

    /**
     * Find queue entries for a particular status
     * within a specified date/time range.
     *
     * The receptionist waiting queue uses this
     * to show only today's WAITING patients.
     *
     * Ordering:
     * 1. URGENT patients first
     * 2. NORMAL patients after urgent patients
     * 3. Within the same priority, earlier
     *    check-in time appears first
     */
    List<QueueEntry>
    findByStatusAndCheckedInAtBetweenOrderByPriorityDescCheckedInAtAsc(
            QueueEntry.QueueStatus status,
            LocalDateTime startOfDay,
            LocalDateTime endOfDay
    );


    /**
     * Find queue entries for a doctor
     * by one status.
     */
    List<QueueEntry> findByDoctorIdAndStatus(
            String doctorId,
            QueueEntry.QueueStatus status
    );


    /**
     * Find queue entries for a doctor
     * by multiple statuses.
     */
    List<QueueEntry> findByDoctorIdAndStatusIn(
            String doctorId,
            List<QueueEntry.QueueStatus> statuses
    );


    // =====================================================
    // TODAY'S ACTIVE DOCTOR QUEUE
    // =====================================================

    /**
     * Find today's active queue entries
     * for a particular doctor.
     *
     * This is used with active statuses:
     *
     * WAITING
     * CALLED
     * IN_CONSULTATION
     *
     * The checked-in date range prevents
     * old queue records from previous days
     * appearing in today's doctor queue.
     */
    List<QueueEntry>
    findByDoctorIdAndStatusInAndCheckedInAtBetween(
            String doctorId,
            List<QueueEntry.QueueStatus> statuses,
            LocalDateTime startOfDay,
            LocalDateTime endOfDay
    );


    /**
     * Find queue entries by branch.
     */
    List<QueueEntry> findByBranchId(
            String branchId
    );


    /**
     * Find queue entries by appointment.
     */
    List<QueueEntry> findByAppointmentId(
            Long appointmentId
    );


    // =====================================================
    // DAILY QUEUE POSITION
    // =====================================================

    /**
     * Find the latest queue position assigned
     * to a doctor during the specified day.
     *
     * This allows queue numbering to restart
     * each day.
     */
    Optional<QueueEntry>
    findTopByDoctorIdAndCheckedInAtBetweenOrderByQueuePositionDesc(
            String doctorId,
            LocalDateTime startOfDay,
            LocalDateTime endOfDay
    );


    // =====================================================
    // DASHBOARD - COMPLETED TODAY
    // =====================================================

    /**
     * Find queue entries with a particular status
     * whose consultation was completed within
     * the specified date/time range.
     *
     * The dashboard uses this with:
     *
     * status = COMPLETED
     * startOfDay = today 00:00
     * endOfDay = tomorrow 00:00
     */
    List<QueueEntry> findByStatusAndCompletedAtBetween(
            QueueEntry.QueueStatus status,
            LocalDateTime startOfDay,
            LocalDateTime endOfDay
    );
}