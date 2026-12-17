package com.globecare.smart_wound_care_backend.visit.repository;

import com.globecare.smart_wound_care_backend.visit.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    /**
     * Retrieves all notifications belonging to a patient,
     * newest notifications first.
     */
    List<Notification> findByPatientIdOrderByCreatedAtDesc(
            String patientId
    );

    /**
     * Retrieves unread notifications belonging to a patient,
     * newest notifications first.
     */
    List<Notification> findByPatientIdAndReadStatusFalseOrderByCreatedAtDesc(
            String patientId
    );

    /**
     * Prevents the same appointment reminder type from
     * being generated more than once for an appointment.
     */
    boolean existsByAppointmentIdAndType(
            Long appointmentId,
            Notification.NotificationType type
    );

    /**
     * Prevents the same queue notification type from
     * being generated more than once for a queue entry.
     */
    boolean existsByQueueEntryIdAndType(
            Long queueEntryId,
            Notification.NotificationType type
    );
}
