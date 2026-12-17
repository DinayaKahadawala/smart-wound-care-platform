package com.globecare.smart_wound_care_backend.admin.controller;

import com.globecare.smart_wound_care_backend.admin.dto.AnalyticsDto;
import com.globecare.smart_wound_care_backend.admin.entity.Invoice;
import com.globecare.smart_wound_care_backend.admin.service.AnalyticsService;
import com.globecare.smart_wound_care_backend.common.ApiResponse;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/**
 * Controller for Clinic Analytics, Reports, Doctor Workload, and CSV Export.

 *Patient, Revenue, and Treatment reports for Branch Manager
 *Executive analytics dashboard
 *Export reports to CSV
 *Follow-up statistics & Care continuity
 */
@RestController
@RequestMapping("/api/analytics")
@PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN', 'ADMINISTRATOR')")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    /**
     * Executive dashboard metrics & charts with date range support
     */
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AnalyticsDto.DashboardSummaryDto>> getDashboardSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        AnalyticsDto.DashboardSummaryDto summary = analyticsService.getDashboardSummary(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Dashboard metrics retrieved", summary));
    }

    /**
     * Daily and monthly patient analytics
     */
    @GetMapping("/patients")
    public ResponseEntity<ApiResponse<AnalyticsDto.PatientAnalyticsDto>> getPatientsAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        AnalyticsDto.PatientAnalyticsDto stats = analyticsService.getPatientAnalytics(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Patient analytics retrieved successfully", stats));
    }

    /**
     * Revenue and collection analytics (net of refunds)
     */
    @GetMapping("/revenue")
    public ResponseEntity<ApiResponse<AnalyticsDto.RevenueAnalyticsDto>> getRevenueAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        AnalyticsDto.RevenueAnalyticsDto stats = analyticsService.getRevenueAnalytics(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Revenue analytics retrieved successfully", stats));
    }

    /**
     * Treatment volumes, durations, costs, and clinical outcomes
     */
    @GetMapping("/treatments")
    public ResponseEntity<ApiResponse<AnalyticsDto.TreatmentAnalyticsDto>> getTreatmentsAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        AnalyticsDto.TreatmentAnalyticsDto stats = analyticsService.getTreatmentAnalytics(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Treatment analytics retrieved successfully", stats));
    }

    /**
     * Doctor workload statistics with date range support
     */
    @GetMapping("/doctor-workload")
    public ResponseEntity<ApiResponse<List<AnalyticsDto.DoctorWorkloadDto>>> getDoctorWorkload(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<AnalyticsDto.DoctorWorkloadDto> workloads = analyticsService.getDoctorWorkloads(startDate, endDate);
        return ResponseEntity.ok(ApiResponse.success("Doctor workload data retrieved", workloads));
    }

    /**
     * Follow-up statistics & care continuity gap analysis
     */
    @GetMapping({"/follow-ups", "/follow-up-stats"})
    public ResponseEntity<ApiResponse<AnalyticsDto.FollowUpStatsDto>> getFollowUpStats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) Long doctorId
    ) {
        AnalyticsDto.FollowUpStatsDto stats = analyticsService.getFollowUpStatistics(startDate, endDate, branch, doctorId);
        return ResponseEntity.ok(ApiResponse.success("Follow-up statistics retrieved", stats));
    }

    /**
     * Generate Patient Demographics and Distribution Report
     */
    @GetMapping("/reports/patient")
    public ResponseEntity<ApiResponse<AnalyticsDto.PatientReportResponseDto>> getPatientReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String branch
    ) {
        AnalyticsDto.PatientReportResponseDto report = analyticsService.generatePatientReport(startDate, endDate, branch);
        return ResponseEntity.ok(ApiResponse.success("Patient report generated successfully", report));
    }

    /**
     * Generate Revenue, Financial Performance, and Collection Report
     */
    @GetMapping("/reports/revenue")
    public ResponseEntity<ApiResponse<AnalyticsDto.RevenueReportResponseDto>> getRevenueReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) Invoice.InvoiceStatus status
    ) {
        AnalyticsDto.RevenueReportResponseDto report = analyticsService.generateRevenueReport(startDate, endDate, branch, status);
        return ResponseEntity.ok(ApiResponse.success("Revenue report generated successfully", report));
    }

    /**
     * Generate Clinical Treatment, Wound Type, and Outcome Report
     */
    @GetMapping("/reports/treatment")
    public ResponseEntity<ApiResponse<AnalyticsDto.TreatmentReportResponseDto>> getTreatmentReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) Long doctorId,
            @RequestParam(required = false) String woundType
    ) {
        AnalyticsDto.TreatmentReportResponseDto report = analyticsService.generateTreatmentReport(startDate, endDate, branch, doctorId, woundType);
        return ResponseEntity.ok(ApiResponse.success("Treatment report generated successfully", report));
    }

    /**
     * Export report as downloadable CSV file
     */
    @GetMapping("/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam(defaultValue = "PATIENT") String type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String branch
    ) {
        String csvContent = analyticsService.exportReportToCsv(type, startDate, endDate, branch);
        byte[] bytes = csvContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);

        String filename = type.toLowerCase() + "_report_" + LocalDate.now() + ".csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=UTF-8")
                .body(bytes);
    }
}