package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.InvoiceApprovalRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository for Branch Manager approval requests and financial changes audit.
 *
 * User Story:
 * - AAM-04: Approve invoice edits, cancellations, and refunds
 */
@Repository
public interface InvoiceApprovalRequestRepository extends JpaRepository<InvoiceApprovalRequest, Long> {

    List<InvoiceApprovalRequest> findByStatusOrderByIdDesc(InvoiceApprovalRequest.ApprovalStatus status);

    List<InvoiceApprovalRequest> findByInvoiceId(Long invoiceId);

    List<InvoiceApprovalRequest> findByOrderByIdDesc();

    List<InvoiceApprovalRequest> findByOrderByRequestedAtDesc();

    @org.springframework.data.jpa.repository.Query("SELECT r FROM InvoiceApprovalRequest r WHERE " +
            "(:status IS NULL OR r.status = :status) AND " +
            "(:search IS NULL OR :search = '' OR " +
            "LOWER(CONCAT('', r.id)) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(CONCAT('', r.invoiceId)) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.patientName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.requestedByStaffName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(r.reason) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "(r.reviewedByStaffName IS NOT NULL AND LOWER(r.reviewedByStaffName) LIKE LOWER(CONCAT('%', :search, '%'))) OR " +
            "(r.managerComments IS NOT NULL AND LOWER(r.managerComments) LIKE LOWER(CONCAT('%', :search, '%')))) " +
            "ORDER BY r.id DESC")
    List<InvoiceApprovalRequest> searchApprovalRequests(
            @org.springframework.data.repository.query.Param("status") InvoiceApprovalRequest.ApprovalStatus status,
            @org.springframework.data.repository.query.Param("search") String search
    );

    long countByStatus(InvoiceApprovalRequest.ApprovalStatus status);
}
