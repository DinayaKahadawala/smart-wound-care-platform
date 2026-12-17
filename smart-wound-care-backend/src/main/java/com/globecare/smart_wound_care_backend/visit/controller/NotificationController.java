package com.globecare.smart_wound_care_backend.visit.controller;

import com.globecare.smart_wound_care_backend.visit.entity.Notification;
import com.globecare.smart_wound_care_backend.visit.service.NotificationService;
import com.globecare.smart_wound_care_backend.common.security.PatientAccessGuard;
import com.globecare.smart_wound_care_backend.visit.repository.NotificationRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final PatientAccessGuard patientAccessGuard;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public NotificationController(
            NotificationService notificationService,
            NotificationRepository notificationRepository,
            PatientAccessGuard patientAccessGuard
    ) {
        this.notificationService = notificationService;
        this.notificationRepository = notificationRepository;
        this.patientAccessGuard = patientAccessGuard;
    }


    // =====================================================
    // SA-17 + SA-18
    // GENERATE REMINDERS FOR A SELECTED DATE
    // =====================================================

    /**
     * Generates appointment and follow-up reminders
     * for active appointments on the selected date.
     *
     * Example:
     * POST /api/notifications/generate-reminders?date=2026-09-22
     */
    // Staff only: patients must not be able to trigger reminder generation.
    @PreAuthorize("!hasRole('PATIENT')")
    @PostMapping("/generate-reminders")
    public ResponseEntity<List<Notification>> generateReminders(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date
    ) {

        List<Notification> notifications =
                notificationService
                        .generateRemindersForDate(date);

        return ResponseEntity.ok(notifications);
    }


    // =====================================================
    // GET ALL NOTIFICATIONS FOR A PATIENT
    // =====================================================

    /**
     * Returns all notifications belonging to
     * the selected patient.
     *
     * Example:
     * GET /api/notifications/patient/P011
     */
    // A patient token may only read its own notifications; staff are unaffected.
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<Notification>> getPatientNotifications(
            @PathVariable String patientId
    ) {

        return ResponseEntity.ok(
                notificationService
                        .getPatientNotifications(patientId)
        );
    }


    // =====================================================
    // GET UNREAD NOTIFICATIONS FOR A PATIENT
    // =====================================================

    /**
     * Returns only unread notifications
     * belonging to the selected patient.
     *
     * Example:
     * GET /api/notifications/patient/P011/unread
     */
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/patient/{patientId}/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(
            @PathVariable String patientId
    ) {

        return ResponseEntity.ok(
                notificationService
                        .getUnreadPatientNotifications(patientId)
        );
    }


    // =====================================================
    // MARK NOTIFICATION AS READ
    // =====================================================

    /**
     * Marks the selected notification as read.
     *
     * Example:
     * PUT /api/notifications/1/read
     */
    @PutMapping("/{notificationId}/read")
    public ResponseEntity<Notification> markNotificationAsRead(
            @PathVariable Long notificationId,
            Authentication authentication
    ) {

        // A patient token may only mark its own notifications as read.
        // Staff tokens pass isSelf() for any patient, as before.
        Notification existing = notificationRepository
                .findById(notificationId)
                .orElse(null);

        if (existing != null
                && !patientAccessGuard.isSelf(authentication, existing.getPatientId())) {
            return ResponseEntity.status(403).build();
        }

        return ResponseEntity.ok(
                notificationService
                        .markAsRead(notificationId)
        );
    }
}