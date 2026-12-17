package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Repository for Invoice management and Revenue analytics.
 *
 * User Stories:
 * - AAM-03: Invoice lookups & listing
 * - AAM-04: Filter by approval / status
 * - AAM-06 & AAM-07: Revenue aggregation queries & filtered performance reporting
 */
@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    Optional<Invoice> findByInvoiceNumber(String invoiceNumber);

    List<Invoice> findByPatientId(String patientId);

    List<Invoice> findByStatus(Invoice.InvoiceStatus status);

    List<Invoice> findByStatusOrderByIdDesc(Invoice.InvoiceStatus status);

    List<Invoice> findAllByOrderByIdDesc();

    List<Invoice> findByIssueDateBetween(LocalDate startDate, LocalDate endDate);

    @Query("SELECT i FROM Invoice i WHERE " +
            "(:startDate IS NULL OR i.issueDate >= :startDate) AND " +
            "(:endDate IS NULL OR i.issueDate <= :endDate) AND " +
            "(:status IS NULL OR i.status = :status) " +
            "ORDER BY i.issueDate DESC, i.id DESC")
    List<Invoice> findFilteredInvoices(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("status") Invoice.InvoiceStatus status
    );

    @Query("SELECT COALESCE(SUM(i.amountPaid - i.totalRefunded), 0) FROM Invoice i WHERE i.status != 'CANCELLED'")
    BigDecimal calculateTotalRevenue();

    @Query("SELECT COALESCE(SUM(i.totalRefunded), 0) FROM Invoice i")
    BigDecimal calculateTotalRefunded();

    @Query("SELECT COALESCE(SUM(i.totalAmount), 0) FROM Invoice i WHERE i.status != 'CANCELLED'")
    BigDecimal calculateTotalBilled();

    @Query("SELECT COALESCE(SUM(i.amountPaid - i.totalRefunded), 0) FROM Invoice i WHERE " +
            "(:startDate IS NULL OR i.issueDate >= :startDate) AND " +
            "(:endDate IS NULL OR i.issueDate <= :endDate) AND i.status != 'CANCELLED'")
    BigDecimal calculateRevenueBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(i.totalAmount), 0) FROM Invoice i WHERE " +
            "(:startDate IS NULL OR i.issueDate >= :startDate) AND " +
            "(:endDate IS NULL OR i.issueDate <= :endDate) AND i.status != 'CANCELLED'")
    BigDecimal calculateBilledBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(i.balanceDue), 0) FROM Invoice i WHERE " +
            "(:startDate IS NULL OR i.issueDate >= :startDate) AND " +
            "(:endDate IS NULL OR i.issueDate <= :endDate) AND i.status IN ('ISSUED', 'PARTIALLY_PAID')")
    BigDecimal calculateOutstandingBalanceBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(i.totalRefunded), 0) FROM Invoice i WHERE " +
            "(:startDate IS NULL OR i.issueDate >= :startDate) AND " +
            "(:endDate IS NULL OR i.issueDate <= :endDate)")
    BigDecimal calculateRefundedBetweenDates(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(i.balanceDue), 0) FROM Invoice i WHERE i.status IN ('ISSUED', 'PARTIALLY_PAID')")
    BigDecimal calculateOutstandingBalance();

    @Query("SELECT i.treatmentType, COALESCE(SUM(i.amountPaid - i.totalRefunded), 0) FROM Invoice i " +
            "WHERE (:startDate IS NULL OR i.issueDate >= :startDate) AND (:endDate IS NULL OR i.issueDate <= :endDate) AND i.status != 'CANCELLED' " +
            "GROUP BY i.treatmentType")
    List<Object[]> findRevenueByTreatmentTypeBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT i.status, COUNT(i), COALESCE(SUM(i.totalAmount), 0) FROM Invoice i " +
            "WHERE (:startDate IS NULL OR i.issueDate >= :startDate) AND (:endDate IS NULL OR i.issueDate <= :endDate) " +
            "GROUP BY i.status")
    List<Object[]> findRevenueByStatusBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COUNT(i) FROM Invoice i WHERE (:startDate IS NULL OR i.issueDate >= :startDate) AND (:endDate IS NULL OR i.issueDate <= :endDate)")
    long countInvoicesBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT COUNT(i) FROM Invoice i WHERE i.status = :status AND (:startDate IS NULL OR i.issueDate >= :startDate) AND (:endDate IS NULL OR i.issueDate <= :endDate)")
    long countInvoicesByStatusBetween(@Param("status") Invoice.InvoiceStatus status, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    long countByStatus(Invoice.InvoiceStatus status);
}