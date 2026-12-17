package com.globecare.smart_wound_care_backend.visit.repository;

import com.globecare.smart_wound_care_backend.visit.entity.PatientVisit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientVisitRepository
        extends JpaRepository<PatientVisit, Long> {

    // Find all visit records belonging to a patient
    List<PatientVisit> findByPatientId(String patientId);

    // Find the visit record linked to a specific appointment
    Optional<PatientVisit> findByAppointmentId(Long appointmentId);

    // Find the visit record linked to a specific queue entry
    Optional<PatientVisit> findByQueueEntryId(Long queueEntryId);

    // Find all visit records recorded by a doctor
    List<PatientVisit> findByDoctorId(String doctorId);


    // =====================================================
    // SA-16
    // FIND PENDING FOLLOW-UP VISITS
    // =====================================================

    /*
     * Returns visits where a follow-up is required
     * but has not yet been scheduled.
     *
     * Most recent visits are shown first.
     */
    List<PatientVisit>
    findByFollowUpRequiredTrueAndFollowUpScheduledFalseOrderByVisitDateDesc();
}