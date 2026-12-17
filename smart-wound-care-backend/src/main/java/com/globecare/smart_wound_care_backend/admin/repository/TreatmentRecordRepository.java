package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.TreatmentRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * Repository for Treatment Records and Doctor Workload calculation.
 *
 * User Stories:
 * - AAM-06: Treatment reporting & outcome statistics
 * - AAM-07: Doctor workload hours & treatment volume tracking
 */
@Repository
public interface TreatmentRecordRepository extends JpaRepository<TreatmentRecord, Long> {

    List<TreatmentRecord> findByTreatmentDateBetween(LocalDate startDate, LocalDate endDate);

    List<TreatmentRecord> findByDoctorId(Long doctorId);

    List<TreatmentRecord> findByPatientId(String patientId);

    List<TreatmentRecord> findByPatientIdOrderByTreatmentDateDesc(String patientId);

    @Query("SELECT t FROM TreatmentRecord t WHERE " +
            "(:startDate IS NULL OR t.treatmentDate >= :startDate) AND " +
            "(:endDate IS NULL OR t.treatmentDate <= :endDate) AND " +
            "(:doctorId IS NULL OR t.doctorId = :doctorId) AND " +
            "(:woundType IS NULL OR :woundType = '' OR LOWER(t.woundType) = LOWER(:woundType)) " +
            "ORDER BY t.treatmentDate DESC, t.id DESC")
    List<TreatmentRecord> findFilteredTreatments(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("doctorId") Long doctorId,
            @Param("woundType") String woundType
    );

    @Query("SELECT COUNT(DISTINCT t.patientId) FROM TreatmentRecord t WHERE t.treatmentDate = :date")
    long countDistinctPatientsTreatedOn(@Param("date") LocalDate date);

    @Query("SELECT COUNT(DISTINCT t.patientId) FROM TreatmentRecord t WHERE t.treatmentDate BETWEEN :startDate AND :endDate")
    long countDistinctPatientsTreatedBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COUNT(t) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate)")
    long countTreatmentsBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(AVG(t.durationMinutes), 0.0) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate)")
    Double calculateAverageDurationBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(t.cost), 0) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate)")
    java.math.BigDecimal calculateTotalCostBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t.doctorName, COUNT(t), SUM(t.durationMinutes), SUM(t.cost) FROM TreatmentRecord t GROUP BY t.doctorName")
    List<Object[]> getDoctorWorkloadSummary();

    @Query("SELECT t.doctorId, t.doctorName, COUNT(t), COALESCE(SUM(t.durationMinutes), 0), COALESCE(SUM(t.cost), 0) FROM TreatmentRecord t " +
            "WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate) " +
            "GROUP BY t.doctorId, t.doctorName")
    List<Object[]> getDoctorWorkloadSummaryBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t.woundType, COUNT(t) FROM TreatmentRecord t GROUP BY t.woundType")
    List<Object[]> countTreatmentsByWoundType();

    @Query("SELECT t.woundType, COUNT(t) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate) GROUP BY t.woundType")
    List<Object[]> countTreatmentsByWoundTypeBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t.outcomeStatus, COUNT(t) FROM TreatmentRecord t GROUP BY t.outcomeStatus")
    List<Object[]> countTreatmentsByOutcome();

    @Query("SELECT t.outcomeStatus, COUNT(t) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate) GROUP BY t.outcomeStatus")
    List<Object[]> countTreatmentsByOutcomeBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t.treatmentType, COUNT(t) FROM TreatmentRecord t GROUP BY t.treatmentType")
    List<Object[]> countTreatmentsByTreatmentType();

    @Query("SELECT t.treatmentType, COUNT(t) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate) GROUP BY t.treatmentType")
    List<Object[]> countTreatmentsByTreatmentTypeBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t.treatmentDate, COUNT(DISTINCT t.patientId) FROM TreatmentRecord t WHERE (:startDate IS NULL OR t.treatmentDate >= :startDate) AND (:endDate IS NULL OR t.treatmentDate <= :endDate) GROUP BY t.treatmentDate ORDER BY t.treatmentDate ASC")
    List<Object[]> countDailyTreatedPatients(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}