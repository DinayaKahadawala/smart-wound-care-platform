package com.globecare.smart_wound_care_backend.patient.repository;

import com.globecare.smart_wound_care_backend.patient.entity.FollowUp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FollowUpRepository extends JpaRepository<FollowUp, Long> {
    List<FollowUp> findByPatientIdOrderByDueDateAsc(String patientId);
    List<FollowUp> findByStatus(String status);
    Optional<FollowUp> findByAppointmentId(String appointmentId);

    // ===== Added for Epic 4 (Admin/Billing) Analytics & Reports =====

    List<FollowUp> findByPatientId(String patientId);

    long countByStatus(String status);

    long countByStatusAndDueDateBetween(String status, LocalDate start, LocalDate end);

    @Query("SELECT COUNT(f) FROM FollowUp f WHERE f.status = 'PENDING' AND f.dueDate >= :today")
    long countUpcomingDueFollowUps(@Param("today") LocalDate today);

    @Query("SELECT f FROM FollowUp f WHERE " +
            "(:startDate IS NULL OR f.dueDate >= :startDate) AND " +
            "(:endDate IS NULL OR f.dueDate <= :endDate) AND " +
            "(:doctorId IS NULL OR f.doctorId = :doctorId) AND " +
            "(:status IS NULL OR f.status = :status) " +
            "ORDER BY f.dueDate DESC, f.id DESC")
    List<FollowUp> findFilteredFollowUps(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("doctorId") String doctorId,
            @Param("status") String status
    );
}