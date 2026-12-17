package com.globecare.smart_wound_care_backend.visit.service;

import com.globecare.smart_wound_care_backend.visit.dto.AppointmentCancellationRequest;
import com.globecare.smart_wound_care_backend.visit.dto.AppointmentRequest;
import com.globecare.smart_wound_care_backend.visit.dto.AppointmentRescheduleRequest;
import com.globecare.smart_wound_care_backend.visit.dto.AppointmentResponse;
import com.globecare.smart_wound_care_backend.visit.entity.Appointment;
import com.globecare.smart_wound_care_backend.visit.entity.DoctorAvailability;
import com.globecare.smart_wound_care_backend.visit.repository.AppointmentRepository;
import com.globecare.smart_wound_care_backend.visit.repository.DoctorAvailabilityRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorAvailabilityRepository doctorAvailabilityRepository;


    public AppointmentService(
            AppointmentRepository appointmentRepository,
            DoctorAvailabilityRepository doctorAvailabilityRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.doctorAvailabilityRepository = doctorAvailabilityRepository;
    }


    // =====================================================
    // SA-01
    // CREATE APPOINTMENT
    // =====================================================

    public AppointmentResponse createAppointment(
            AppointmentRequest request
    ) {

        // =================================================
        // 1. VALIDATE APPOINTMENT DATE
        // =================================================

        LocalDate today = LocalDate.now();

        if (request.getAppointmentDate().isBefore(today)) {

            throw new IllegalArgumentException(
                    "Appointment date cannot be in the past"
            );
        }


        // =================================================
        // 2. CHECK DOCTOR AVAILABILITY
        // =================================================

        List<DoctorAvailability> availabilityList =
                doctorAvailabilityRepository
                        .findByDoctorIdAndAvailableDateAndAvailableTrue(
                                request.getDoctorId(),
                                request.getAppointmentDate()
                        );


        if (availabilityList.isEmpty()) {

            throw new IllegalArgumentException(
                    "Doctor is not available on the selected date"
            );
        }


        // =================================================
        // 3. VALIDATE APPOINTMENT TIME
        // =================================================

        boolean timeIsAvailable =
                availabilityList
                        .stream()
                        .anyMatch(
                                availability ->
                                        !request.getAppointmentTime()
                                                .isBefore(
                                                        availability.getStartTime()
                                                )
                                                &&
                                                request.getAppointmentTime()
                                                        .isBefore(
                                                                availability.getEndTime()
                                                        )
                        );


        if (!timeIsAvailable) {

            throw new IllegalArgumentException(
                    "Selected appointment time is outside the doctor's available hours"
            );
        }


        // =================================================
        // 4. PREVENT EXACT DOUBLE BOOKING
        // =================================================

        boolean alreadyBooked =
                appointmentRepository
                        .existsByDoctorIdAndAppointmentDateAndAppointmentTime(
                                request.getDoctorId(),
                                request.getAppointmentDate(),
                                request.getAppointmentTime()
                        );


        if (alreadyBooked) {

            throw new IllegalArgumentException(
                    "Doctor already has an appointment at the selected time"
            );
        }


        // =================================================
        // 5. CREATE APPOINTMENT ENTITY
        // =================================================

        Appointment appointment =
                Appointment.builder()

                        .branchId("GAL001")

                        .patientId(
                                request.getPatientId()
                        )

                        .doctorId(
                                request.getDoctorId()
                        )

                        .appointmentDate(
                                request.getAppointmentDate()
                        )

                        .appointmentTime(
                                request.getAppointmentTime()
                        )

                        .appointmentType(
                                request.getAppointmentType()
                        )

                        .status(
                                Appointment.AppointmentStatus.SCHEDULED
                        )

                        .reason(
                                request.getReason()
                        )

                        .build();


        // =================================================
        // 6. SAVE TO MYSQL
        // =================================================

        Appointment savedAppointment =
                appointmentRepository.save(
                        appointment
                );


        // =================================================
        // 7. RETURN RESPONSE DTO
        // =================================================

        return convertToResponse(
                savedAppointment
        );
    }


    // =====================================================
    // SA-03
    // RESCHEDULE APPOINTMENT
    // =====================================================

    public AppointmentResponse rescheduleAppointment(
            Long appointmentId,
            AppointmentRescheduleRequest request
    ) {

        // =================================================
        // 1. FIND EXISTING APPOINTMENT
        // =================================================

        Appointment appointment =
                appointmentRepository
                        .findById(appointmentId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Appointment not found"
                                )
                        );


        // =================================================
        // 2. VALIDATE APPOINTMENT STATUS
        // =================================================

        if (appointment.getStatus()
                == Appointment.AppointmentStatus.CANCELLED) {

            throw new IllegalArgumentException(
                    "Cancelled appointment cannot be rescheduled"
            );
        }


        if (appointment.getStatus()
                == Appointment.AppointmentStatus.COMPLETED) {

            throw new IllegalArgumentException(
                    "Completed appointment cannot be rescheduled"
            );
        }


        if (appointment.getStatus()
                == Appointment.AppointmentStatus.NO_SHOW) {

            throw new IllegalArgumentException(
                    "No-show appointment cannot be rescheduled"
            );
        }


        // =================================================
        // 3. VALIDATE NEW APPOINTMENT DATE
        // =================================================

        LocalDate today = LocalDate.now();

        if (request.getAppointmentDate().isBefore(today)) {

            throw new IllegalArgumentException(
                    "New appointment date cannot be in the past"
            );
        }


        // =================================================
        // 4. CHECK DOCTOR AVAILABILITY
        // =================================================

        List<DoctorAvailability> availabilityList =
                doctorAvailabilityRepository
                        .findByDoctorIdAndAvailableDateAndAvailableTrue(
                                appointment.getDoctorId(),
                                request.getAppointmentDate()
                        );


        if (availabilityList.isEmpty()) {

            throw new IllegalArgumentException(
                    "Doctor is not available on the selected date"
            );
        }


        // =================================================
        // 5. VALIDATE NEW APPOINTMENT TIME
        // =================================================

        boolean timeIsAvailable =
                availabilityList
                        .stream()
                        .anyMatch(
                                availability ->
                                        !request.getAppointmentTime()
                                                .isBefore(
                                                        availability.getStartTime()
                                                )
                                                &&
                                                request.getAppointmentTime()
                                                        .isBefore(
                                                                availability.getEndTime()
                                                        )
                        );


        if (!timeIsAvailable) {

            throw new IllegalArgumentException(
                    "Selected appointment time is outside the doctor's available hours"
            );
        }


        // =================================================
        // 6. CHECK FOR ANOTHER APPOINTMENT IN NEW SLOT
        // =================================================

        boolean alreadyBooked =
                appointmentRepository
                        .existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndIdNotAndStatusNot(
                                appointment.getDoctorId(),
                                request.getAppointmentDate(),
                                request.getAppointmentTime(),
                                appointment.getId(),
                                Appointment.AppointmentStatus.CANCELLED
                        );


        if (alreadyBooked) {

            throw new IllegalArgumentException(
                    "Doctor already has another appointment at the selected time"
            );
        }


        // =================================================
        // 7. UPDATE EXISTING APPOINTMENT
        // =================================================

        appointment.setAppointmentDate(
                request.getAppointmentDate()
        );

        appointment.setAppointmentTime(
                request.getAppointmentTime()
        );

        appointment.setRescheduleReason(
                request.getRescheduleReason()
        );

        appointment.setStatus(
                Appointment.AppointmentStatus.RESCHEDULED
        );


        // =================================================
        // 8. SAVE UPDATED APPOINTMENT
        // =================================================

        Appointment updatedAppointment =
                appointmentRepository.save(
                        appointment
                );


        // =================================================
        // 9. RETURN UPDATED RESPONSE
        // =================================================

        return convertToResponse(
                updatedAppointment
        );
    }


    // =====================================================
    // SA-04
    // CANCEL APPOINTMENT
    // =====================================================

    public AppointmentResponse cancelAppointment(
            Long appointmentId,
            AppointmentCancellationRequest request
    ) {

        // =================================================
        // 1. FIND EXISTING APPOINTMENT
        // =================================================

        Appointment appointment =
                appointmentRepository
                        .findById(appointmentId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Appointment not found"
                                )
                        );


        // =================================================
        // 2. VALIDATE APPOINTMENT STATUS
        // =================================================

        if (appointment.getStatus()
                == Appointment.AppointmentStatus.CANCELLED) {

            throw new IllegalArgumentException(
                    "Appointment is already cancelled"
            );
        }


        if (appointment.getStatus()
                == Appointment.AppointmentStatus.COMPLETED) {

            throw new IllegalArgumentException(
                    "Completed appointment cannot be cancelled"
            );
        }


        if (appointment.getStatus()
                == Appointment.AppointmentStatus.NO_SHOW) {

            throw new IllegalArgumentException(
                    "No-show appointment cannot be cancelled"
            );
        }


        // =================================================
        // 3. RECORD CANCELLATION REASON
        // =================================================

        appointment.setCancellationReason(
                request.getCancellationReason()
        );


        // =================================================
        // 4. CHANGE APPOINTMENT STATUS
        // =================================================

        appointment.setStatus(
                Appointment.AppointmentStatus.CANCELLED
        );


        // =================================================
        // 5. SAVE UPDATED APPOINTMENT
        // =================================================

        Appointment cancelledAppointment =
                appointmentRepository.save(
                        appointment
                );


        // =================================================
        // 6. RETURN UPDATED RESPONSE
        // =================================================

        return convertToResponse(
                cancelledAppointment
        );
    }


    // =====================================================
    // DASHBOARD
    // GET TODAY'S APPOINTMENTS
    // =====================================================

    public List<AppointmentResponse> getTodayAppointments() {

        LocalDate today =
                LocalDate.now();


        return appointmentRepository
                .findByAppointmentDate(
                        today
                )
                .stream()
                .map(this::convertToResponse)
                .toList();
    }


    // =====================================================
    // SA-05
    // GET APPOINTMENTS BY SELECTED CALENDAR DATE
    // =====================================================

    /**
     * Retrieves all appointments scheduled for a selected date.
     *
     * Used by the Appointment Calendar so the receptionist
     * can select a date and view the appointments belonging
     * to that day.
     */
    public List<AppointmentResponse> getAppointmentsByDate(
            LocalDate appointmentDate
    ) {

        return appointmentRepository
                .findByAppointmentDate(
                        appointmentDate
                )
                .stream()
                .map(this::convertToResponse)
                .toList();
    }


    // =====================================================
    // GET APPOINTMENT BY ID
    // Used when connecting Appointment with Patient Check-In
    // =====================================================

    public AppointmentResponse getAppointmentById(
            Long appointmentId
    ) {

        Appointment appointment =
                appointmentRepository
                        .findById(appointmentId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Appointment not found"
                                )
                        );

        return convertToResponse(
                appointment
        );
    }


    // =====================================================
    // GET DOCTOR APPOINTMENTS BY DATE
    // Used to identify and freeze already booked time slots
    // =====================================================

    public List<AppointmentResponse> getDoctorAppointmentsByDate(
            String doctorId,
            LocalDate appointmentDate
    ) {

        return appointmentRepository
                .findByDoctorIdAndAppointmentDate(
                        doctorId,
                        appointmentDate
                )
                .stream()
                .map(this::convertToResponse)
                .toList();
    }


    // =====================================================
    // PATIENT PORTAL (EP02)
    // GET A PATIENT'S OWN APPOINTMENTS
    // =====================================================

    /**
     * Retrieves every appointment booked for a specific patient,
     * most recently created first, so the Patient Portal can show
     * upcoming and past appointments (date, time, status).
     */
    public List<AppointmentResponse> getAppointmentsByPatientId(
            String patientId
    ) {

        return appointmentRepository
                .findByPatientId(patientId)
                .stream()
                .sorted(
                        (a, b) -> {
                            int dateCompare = b.getAppointmentDate().compareTo(a.getAppointmentDate());
                            if (dateCompare != 0) return dateCompare;
                            return b.getAppointmentTime().compareTo(a.getAppointmentTime());
                        }
                )
                .map(this::convertToResponse)
                .toList();
    }


    // =====================================================
    // ENTITY -> RESPONSE DTO
    // =====================================================

    private AppointmentResponse convertToResponse(
            Appointment appointment
    ) {

        return new AppointmentResponse(

                appointment.getId(),

                appointment.getBranchId(),

                appointment.getPatientId(),

                appointment.getDoctorId(),

                appointment.getAppointmentDate(),

                appointment.getAppointmentTime(),

                appointment.getAppointmentType(),

                appointment.getStatus(),

                appointment.getReason(),

                appointment.getRescheduleReason(),

                appointment.getCancellationReason(),

                appointment.getCreatedAt(),

                appointment.getUpdatedAt()
        );
    }
}