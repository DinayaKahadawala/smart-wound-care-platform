package com.globecare.smart_wound_care_backend.visit.controller;

import com.globecare.smart_wound_care_backend.visit.dto.AppointmentCancellationRequest;
import com.globecare.smart_wound_care_backend.visit.dto.AppointmentRequest;
import com.globecare.smart_wound_care_backend.visit.dto.AppointmentRescheduleRequest;
import com.globecare.smart_wound_care_backend.visit.dto.AppointmentResponse;
import com.globecare.smart_wound_care_backend.visit.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public AppointmentController(
            AppointmentService appointmentService
    ) {
        this.appointmentService = appointmentService;
    }


    // =====================================================
    // SA-01
    // CREATE APPOINTMENT
    // =====================================================

    /**
     * Receptionist books an appointment for a patient.
     */
    @PostMapping
    public ResponseEntity<AppointmentResponse> createAppointment(
            @Valid @RequestBody AppointmentRequest request
    ) {

        AppointmentResponse response =
                appointmentService.createAppointment(request);

        return new ResponseEntity<>(
                response,
                HttpStatus.CREATED
        );
    }


    // =====================================================
    // SA-03
    // RESCHEDULE APPOINTMENT
    // =====================================================

    /**
     * Reschedules an existing appointment.
     *
     * The patient, doctor, appointment type and original
     * appointment reason remain unchanged.
     *
     * Only the appointment date, appointment time and
     * reschedule reason are updated.
     */
    @PutMapping("/{appointmentId}/reschedule")
    public ResponseEntity<AppointmentResponse> rescheduleAppointment(
            @PathVariable Long appointmentId,
            @Valid @RequestBody AppointmentRescheduleRequest request
    ) {

        AppointmentResponse response =
                appointmentService.rescheduleAppointment(
                        appointmentId,
                        request
                );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-04
    // CANCEL APPOINTMENT
    // =====================================================

    /**
     * Cancels an existing appointment.
     *
     * The appointment is not physically deleted.
     * Its status is changed to CANCELLED and the
     * cancellation reason is stored for history.
     */
    @PutMapping("/{appointmentId}/cancel")
    public ResponseEntity<AppointmentResponse> cancelAppointment(
            @PathVariable Long appointmentId,
            @Valid @RequestBody AppointmentCancellationRequest request
    ) {

        AppointmentResponse response =
                appointmentService.cancelAppointment(
                        appointmentId,
                        request
                );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // DASHBOARD
    // GET TODAY'S APPOINTMENTS
    // =====================================================

    /**
     * Retrieve all appointments scheduled for today.
     *
     * Used by the EP03 dashboard to calculate
     * the "Today's Appointments" summary card.
     */
    @GetMapping("/today")
    public ResponseEntity<List<AppointmentResponse>>
    getTodayAppointments() {

        List<AppointmentResponse> response =
                appointmentService.getTodayAppointments();

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // SA-05
    // GET APPOINTMENTS BY CALENDAR DATE
    // =====================================================

    /**
     * Retrieve all appointments scheduled for a selected date.
     *
     * Used by the Appointment Calendar so the receptionist
     * can select a date and view that day's appointments.
     */
    @GetMapping("/date")
    public ResponseEntity<List<AppointmentResponse>>
    getAppointmentsByDate(
            @RequestParam LocalDate date
    ) {

        List<AppointmentResponse> response =
                appointmentService.getAppointmentsByDate(
                        date
                );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // GET DOCTOR APPOINTMENTS BY DATE
    // USED TO IDENTIFY/FREEZE BOOKED TIME SLOTS
    // =====================================================

    /**
     * Retrieve appointments belonging to a doctor
     * on a selected date.
     *
     * The frontend uses these appointments to identify
     * which time slots are already occupied.
     */
    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<List<AppointmentResponse>>
    getDoctorAppointmentsByDate(
            @PathVariable String doctorId,
            @RequestParam LocalDate date
    ) {

        List<AppointmentResponse> response =
                appointmentService.getDoctorAppointmentsByDate(
                        doctorId,
                        date
                );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // PATIENT PORTAL (EP02)
    // GET A PATIENT'S OWN APPOINTMENTS
    // =====================================================

    /**
     * Retrieve every appointment booked for a specific patient.
     *
     * Used by the Patient Portal so a patient can see their own
     * upcoming and past appointments (date, time, status).
     *
     * Staff can look up any patient; a patient token can only look up
     * its own appointments.
     */
    @PreAuthorize("@patientAccessGuard.isSelf(authentication, #patientId)")
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<AppointmentResponse>>
    getAppointmentsByPatientId(
            @PathVariable String patientId
    ) {

        List<AppointmentResponse> response =
                appointmentService.getAppointmentsByPatientId(
                        patientId
                );

        return ResponseEntity.ok(response);
    }


    // =====================================================
    // GET APPOINTMENT BY ID
    // APPOINTMENT -> PATIENT CHECK-IN INTEGRATION
    // =====================================================

    /**
     * Retrieve a specific appointment using its ID.
     *
     * Used by Patient Check-In so patient and doctor
     * information comes directly from the appointment.
     */
    @GetMapping("/{appointmentId}")
    public ResponseEntity<AppointmentResponse> getAppointmentById(
            @PathVariable Long appointmentId
    ) {

        AppointmentResponse response =
                appointmentService.getAppointmentById(
                        appointmentId
                );

        return ResponseEntity.ok(response);
    }
}