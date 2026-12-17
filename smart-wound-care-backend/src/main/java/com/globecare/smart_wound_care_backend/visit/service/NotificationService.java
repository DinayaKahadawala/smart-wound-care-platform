package com.globecare.smart_wound_care_backend.visit.service;

import com.globecare.smart_wound_care_backend.visit.entity.Appointment;
import com.globecare.smart_wound_care_backend.visit.entity.Notification;
import com.globecare.smart_wound_care_backend.visit.entity.QueueEntry;
import com.globecare.smart_wound_care_backend.visit.repository.AppointmentRepository;
import com.globecare.smart_wound_care_backend.visit.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final AppointmentRepository appointmentRepository;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public NotificationService(
            NotificationRepository notificationRepository,
            AppointmentRepository appointmentRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.appointmentRepository = appointmentRepository;
    }


    // =====================================================
    // SA-17 + SA-18
    // GENERATE UPCOMING APPOINTMENT REMINDERS
    // =====================================================

    /**
     * Generates reminders for appointments scheduled
     * for the supplied reminder date.
     *
     * STANDARD / URGENT appointments create
     * APPOINTMENT_REMINDER notifications.
     *
     * FOLLOW_UP appointments create
     * FOLLOW_UP_REMINDER notifications.
     *
     * Cancelled, completed and no-show appointments
     * do not generate reminders.
     */
    public List<Notification> generateRemindersForDate(
            LocalDate reminderDate
    ) {

        List<Appointment> appointments =
                appointmentRepository.findByAppointmentDate(
                        reminderDate
                );


        for (Appointment appointment : appointments) {

            // =============================================
            // ONLY ACTIVE APPOINTMENTS RECEIVE REMINDERS
            // =============================================

            boolean activeAppointment =
                    appointment.getStatus()
                            == Appointment.AppointmentStatus.SCHEDULED
                            ||
                            appointment.getStatus()
                                    == Appointment.AppointmentStatus.RESCHEDULED;


            if (!activeAppointment) {
                continue;
            }


            // =============================================
            // DETERMINE REMINDER TYPE
            // =============================================

            Notification.NotificationType notificationType;

            if (
                    appointment.getAppointmentType()
                            == Appointment.AppointmentType.FOLLOW_UP
            ) {

                // SA-18
                notificationType =
                        Notification.NotificationType.FOLLOW_UP_REMINDER;

            } else {

                // SA-17
                notificationType =
                        Notification.NotificationType.APPOINTMENT_REMINDER;
            }


            // =============================================
            // PREVENT DUPLICATE REMINDERS
            // =============================================

            boolean reminderAlreadyExists =
                    notificationRepository
                            .existsByAppointmentIdAndType(
                                    appointment.getId(),
                                    notificationType
                            );


            if (reminderAlreadyExists) {
                continue;
            }


            // =============================================
            // BUILD REMINDER MESSAGE
            // =============================================

            String message;

            if (
                    notificationType
                            == Notification.NotificationType.FOLLOW_UP_REMINDER
            ) {

                message =
                        "Follow-up reminder: You have a follow-up appointment "
                                + "with Doctor "
                                + appointment.getDoctorId()
                                + " on "
                                + appointment.getAppointmentDate()
                                + " at "
                                + appointment.getAppointmentTime()
                                + ".";

            } else {

                message =
                        "Appointment reminder: You have an appointment "
                                + "with Doctor "
                                + appointment.getDoctorId()
                                + " on "
                                + appointment.getAppointmentDate()
                                + " at "
                                + appointment.getAppointmentTime()
                                + ".";
            }


            // =============================================
            // CREATE NOTIFICATION
            // =============================================

            Notification notification =
                    Notification.builder()

                            .branchId(
                                    appointment.getBranchId()
                            )

                            .patientId(
                                    appointment.getPatientId()
                            )

                            .appointmentId(
                                    appointment.getId()
                            )

                            .queueEntryId(null)

                            .type(
                                    notificationType
                            )

                            .message(
                                    message
                            )

                            .readStatus(false)

                            .build();


            notificationRepository.save(
                    notification
            );
        }


        // =============================================
        // RETURN REMINDERS FOR REQUESTED DATE
        // =============================================

        return notificationRepository
                .findAll()
                .stream()
                .filter(notification ->
                        notification.getAppointmentId() != null
                )
                .filter(notification ->
                        appointments
                                .stream()
                                .anyMatch(appointment ->
                                        appointment.getId()
                                                .equals(
                                                        notification
                                                                .getAppointmentId()
                                                )
                                )
                )
                .toList();
    }


    // =====================================================
    // SA-19
    // CREATE QUEUE NOTIFICATION
    // =====================================================

    /**
     * Creates an in-system notification for a patient
     * when an important queue event occurs.
     *
     * Examples:
     * - Patient joins the waiting queue.
     * - Patient's queue token is called.
     *
     * The queue entry has already been saved before this
     * method is called, so its database ID and queue token
     * are available for the notification.
     */
    public Notification createQueueNotification(
            QueueEntry queueEntry,
            String message
    ) {

        if (queueEntry == null) {
            throw new IllegalArgumentException(
                    "Queue entry is required"
            );
        }


        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException(
                    "Queue notification message is required"
            );
        }


        Notification notification =
                Notification.builder()

                        .branchId(
                                queueEntry.getBranchId()
                        )

                        .patientId(
                                queueEntry.getPatientId()
                        )

                        .appointmentId(
                                queueEntry.getAppointmentId()
                        )

                        .queueEntryId(
                                queueEntry.getId()
                        )

                        .type(
                                Notification.NotificationType.QUEUE_NOTIFICATION
                        )

                        .message(
                                message
                        )

                        .readStatus(false)

                        .build();


        return notificationRepository.save(
                notification
        );
    }


    // =====================================================
    // GET ALL PATIENT NOTIFICATIONS
    // =====================================================

    /**
     * Returns a patient's notification history,
     * newest notification first.
     */
    public List<Notification> getPatientNotifications(
            String patientId
    ) {

        return notificationRepository
                .findByPatientIdOrderByCreatedAtDesc(
                        patientId
                );
    }


    // =====================================================
    // GET UNREAD PATIENT NOTIFICATIONS
    // =====================================================

    /**
     * Returns only unread notifications for a patient.
     */
    public List<Notification> getUnreadPatientNotifications(
            String patientId
    ) {

        return notificationRepository
                .findByPatientIdAndReadStatusFalseOrderByCreatedAtDesc(
                        patientId
                );
    }


    // =====================================================
    // MARK NOTIFICATION AS READ
    // =====================================================

    /**
     * Marks an existing notification as read.
     */
    public Notification markAsRead(
            Long notificationId
    ) {

        Notification notification =
                notificationRepository
                        .findById(notificationId)
                        .orElseThrow(
                                () -> new IllegalArgumentException(
                                        "Notification not found"
                                )
                        );


        notification.setReadStatus(true);


        return notificationRepository.save(
                notification
        );
    }
}