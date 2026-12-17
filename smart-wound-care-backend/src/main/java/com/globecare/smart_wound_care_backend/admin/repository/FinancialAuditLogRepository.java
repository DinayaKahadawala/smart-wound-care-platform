package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.FinancialAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA Repository for FinancialAuditLog.
 *
 * User Stories:
 * - AAM-03: Auditing billing & payment records
 * - AAM-04: Auditing financial change approvals
 */
@Repository
public interface FinancialAuditLogRepository extends JpaRepository<FinancialAuditLog, Long> {

    List<FinancialAuditLog> findByInvoiceIdOrderByTimestampDesc(Long invoiceId);

    List<FinancialAuditLog> findAllByOrderByTimestampDesc();
}
