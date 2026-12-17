package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for Payment records and financial transaction audit.
 *
 * User Stories:
 * - AAM-03: Record payments against invoices
 * - AAM-06: Revenue breakdown reporting
 */
@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByInvoiceId(Long invoiceId);

    List<Payment> findByPaymentDateBetween(LocalDateTime startDateTime, LocalDateTime endDateTime);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.paymentDate BETWEEN :start AND :end")
    BigDecimal calculateTotalPaymentsBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT p.paymentMethod, SUM(p.amount) FROM Payment p GROUP BY p.paymentMethod")
    List<Object[]> findRevenueGroupedByPaymentMethod();

    @Query("SELECT p.paymentMethod, SUM(p.amount) FROM Payment p WHERE " +
            "(:start IS NULL OR p.paymentDate >= :start) AND " +
            "(:end IS NULL OR p.paymentDate <= :end) " +
            "GROUP BY p.paymentMethod")
    List<Object[]> findRevenueGroupedByPaymentMethodBetween(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );
}
