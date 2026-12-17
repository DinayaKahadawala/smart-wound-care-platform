package com.globecare.smart_wound_care_backend.visit.repository;

import com.globecare.smart_wound_care_backend.visit.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Repository layer for Appointment database operations
 * in Epic 3: Smart Appointment, Queue and Patient Visit Management.
 *
 * JpaRepository provides standard CRUD operations such as
 * save, findById, findAll and deleteById.
 */
@Repository
public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    /**
     * Finds all appointments belonging to a particular patient.
     */
    List<Appointment> findByPatientId(String patientId);

    /**
     * Finds all appointments assigned to a particular doctor.
     */
    List<Appointment> findByDoctorId(String doctorId);

    /**
     * Finds appointments scheduled on a particular date.
     * Useful for the daily appointment calendar.
     */
    List<Appointment> findByAppointmentDate(
            LocalDate appointmentDate
    );

    /**
     * Finds a doctor's appointments for a particular date.
     * Used when checking the doctor's daily schedule.
     */
    List<Appointment> findByDoctorIdAndAppointmentDate(
            String doctorId,
            LocalDate appointmentDate
    );

    /**
     * Finds appointments according to their lifecycle status.
     * Example: SCHEDULED, CANCELLED or COMPLETED.
     */
    List<Appointment> findByStatus(
            Appointment.AppointmentStatus status
    );

    /**
     * Finds appointments for a particular branch.
     * This supports the Galle pilot while keeping the design
     * ready for future multi-branch expansion.
     */
    List<Appointment> findByBranchId(
            String branchId
    );

    /**
     * Checks whether a doctor already has an appointment
     * at the selected date and time.
     *
     * Used when creating a new appointment.
     */
    boolean existsByDoctorIdAndAppointmentDateAndAppointmentTime(
            String doctorId,
            LocalDate appointmentDate,
            LocalTime appointmentTime
    );

    /**
     * Checks whether ANOTHER appointment already occupies
     * the selected doctor's date and time.
     *
     * The current appointment ID is excluded so that an
     * appointment can be rescheduled without detecting
     * itself as a scheduling conflict.
     *
     * CANCELLED appointments are ignored because their
     * previous time slots should become available again.
     */
    boolean existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndIdNotAndStatusNot(
            String doctorId,
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            Long id,
            Appointment.AppointmentStatus status
    );
}

