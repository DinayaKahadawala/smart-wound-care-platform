package com.globecare.smart_wound_care_backend.clinical.controller;

import com.globecare.smart_wound_care_backend.admin.dto.BillingDto;
import com.globecare.smart_wound_care_backend.admin.entity.TreatmentRecord;
import com.globecare.smart_wound_care_backend.admin.service.BillingService;
import com.globecare.smart_wound_care_backend.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Lets a DOCTOR log a billable clinical treatment (wound type, treatment
 * type, duration, cost, outcome) after providing care, so it reaches
 * Billing's "select a treatment" list (BillingController.getTreatmentsForBilling)
 * and the Analytics Dashboard's treatment/doctor-workload figures.
 *
 * This is deliberately its own controller, separate from /api/billing/**
 * (RECEPTIONIST, ADMINISTRATOR, BRANCH_MANAGER) — deciding what wound type
 * was treated, what procedure was done, and what the clinical outcome was
 * is a clinical judgment call, not a back-office billing task, so only
 * DOCTOR can create these records. Billing staff can still read/select
 * from the list (see BillingController), just not author new entries.
 *
 * The actual save logic lives in BillingService.createTreatmentRecord()
 * since that's where TreatmentRecordRepository/PatientRepository/
 * StaffRepository were already wired; this controller just gives it a
 * properly role-restricted entry point.
 */
@RestController
@RequestMapping("/api/treatment-records")
public class TreatmentRecordController {

    private final BillingService billingService;

    public TreatmentRecordController(BillingService billingService) {
        this.billingService = billingService;
    }

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<TreatmentRecord>> createTreatmentRecord(
            @Valid @RequestBody BillingDto.TreatmentRecordCreateRequest request
    ) {
        TreatmentRecord record = billingService.createTreatmentRecord(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Treatment record logged successfully", record));
    }
}