package com.globecare.smart_wound_care_backend.admin.repository;

import com.globecare.smart_wound_care_backend.admin.entity.Refund;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RefundRepository extends JpaRepository<Refund, Long> {

    List<Refund> findByInvoiceId(Long invoiceId);

    List<Refund> findByInvoiceIdOrderByRefundDateDesc(Long invoiceId);

    List<Refund> findByPaymentId(Long paymentId);

    List<Refund> findAllByOrderByRefundDateDesc();

    Optional<Refund> findByRefundNumber(String refundNumber);
}
