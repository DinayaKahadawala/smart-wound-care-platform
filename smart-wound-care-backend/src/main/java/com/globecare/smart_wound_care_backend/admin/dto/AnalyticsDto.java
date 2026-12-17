package com.globecare.smart_wound_care_backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * DTOs for Analytics, Reports, Doctor Workload, and Follow-up Statistics.
 *
 * User Stories:
 * - AAM-06: Performance Reports (Patient, Revenue, Treatment)
 * - AAM-07: Analytics Dashboard (Patient Counts, Revenue Stats, Doctor Workload)
 * - AAM-09: Follow-up Statistics & Care Continuity Gap Analysis
 */
public class AnalyticsDto {

    // ==========================================
    // AAM-07: Executive Dashboard DTOs
    // ==========================================
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RevenueSummaryDto {
        private BigDecimal totalRevenue;          // Total amount collected
        private BigDecimal outstandingBalance;     // Outstanding balance due
        private BigDecimal totalBilled;            // Total invoice amounts
        private double collectionRatePercentage;   // (Collected / Billed) * 100
        private List<MonthlyRevenueItem> monthlyTrends;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DashboardSummaryDto {
        // Date range context
        private LocalDate startDate;
        private LocalDate endDate;

        // 8 Suggested Core Dashboard Cards (Epic 4 / AAM-07 / AAM-09)
        private long todayPatientsCount;         // 1. Today's Patients (daily count)
        private long thisMonthPatientsCount;     // 2. This Month's Patients (monthly count)
        private BigDecimal totalRevenue;          // 3. Total Revenue (net collected minus refunds)
        private long totalTreatments;            // 4. Total Treatments
        private int activeDoctorsCount;          // 5. Doctor Workload (active clinicians count)
        private long followUpsDue;               // 6. Follow-ups Due (scheduled today or upcoming)
        private long followUpsCompleted;         // 7. Follow-ups Completed
        private long missedFollowUps;            // 8. Missed Follow-ups (care continuity gaps)

        // Detailed breakdowns
        private long patientCount;
        private RevenueSummaryDto revenue;
        private List<DoctorWorkloadDto> doctorWorkload;
        private FollowUpStatsDto followUpStatistics;

        // Additional operational KPIs
        private long treatmentCount;
        private double doctorWorkloadAvgHours;
        private long activeStaffCount;
        private long pendingApprovalsCount;
        private double careContinuityRate;

        // Category breakdowns
        private Map<String, Long> patientWoundDistribution;
        private Map<String, Long> treatmentDistribution;
    }

    // ==========================================
    // Dedicated Analytics DTOs for Granular Endpoints
    // ==========================================
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PatientDailyCountItem {
        private LocalDate date;
        private long registeredCount;
        private long treatedCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PatientMonthlyCountItem {
        private String month;
        private long registeredCount;
        private long treatedCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PatientAnalyticsDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private long todayCount;
        private long thisMonthCount;
        private long totalCount;
        private double averageAge;
        private List<PatientDailyCountItem> dailyTrends;
        private List<PatientMonthlyCountItem> monthlyTrends;
        private Map<String, Long> woundTypeDistribution;
        private Map<String, Long> genderDistribution;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RevenueAnalyticsDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private BigDecimal totalRevenue;          // Net collected: amountPaid - totalRefunded
        private BigDecimal totalBilled;           // Total invoice amount
        private BigDecimal outstandingBalance;    // Balance due
        private BigDecimal totalRefunded;         // Total refunds issued
        private double collectionRatePercentage;  // (totalRevenue / totalBilled) * 100
        private long totalInvoices;
        private long paidInvoicesCount;
        private long pendingInvoicesCount;
        private Map<String, BigDecimal> revenueByTreatmentType;
        private Map<String, BigDecimal> revenueByPaymentMethod;
        private Map<String, BigDecimal> revenueByStatus;
        private List<MonthlyRevenueItem> monthlyTrends;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TreatmentAnalyticsDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private long totalTreatments;
        private double averageDurationMinutes;
        private BigDecimal totalCost;
        private Map<String, Long> outcomeDistribution;
        private Map<String, Long> woundTypeDistribution;
        private Map<String, Long> treatmentTypeDistribution;
        private List<DoctorWorkloadDto> doctorWorkload;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MonthlyRevenueItem {
        private String month;
        private BigDecimal revenue;
        private long patientCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DoctorWorkloadDto {
        private Long doctorId;
        private String doctorName;
        private String specialization;
        private long treatmentsConducted;
        private double totalHoursLogged;
        private BigDecimal revenueGenerated;
        private String status;
    }

    // ==========================================
    // AAM-09: Follow-Up Statistics DTOs
    // ==========================================
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FollowUpStatsDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private String branch;
        private Long doctorId;

        // Statistics
        private long totalScheduled;
        private long totalCompleted;
        private long totalMissed;
        private long totalCancelled;
        private double careContinuityRatePercentage;

        // Gap analysis breakdown & list of actionable missed follow-ups
        private Map<String, Long> gapReasonBreakdown;
        private List<MissedFollowUpItem> recentMissedFollowUps;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MissedFollowUpItem {
        private Long followUpId;
        private String patientId;
        private String patientName;
        private String contactNumber;
        private String doctorName;
        private String woundType;
        private LocalDate scheduledDate;
        private String gapReason;
        private String notes;
    }

    // ==========================================
    // AAM-06: Patient Report DTOs
    // ==========================================
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PatientReportRow {
        private String id;
        private String patientIdentifier;
        private String fullName;
        private String gender;
        private Integer age;
        private String contactNumber;
        private String email;
        private String primaryWoundType;
        private LocalDate registeredDate;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PatientReportResponseDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private String branch;
        private LocalDateTime generatedAt;

        // Aggregated Statistics
        private long totalPatients;
        private double averageAge;
        private Map<String, Long> genderDistribution;
        private Map<String, Long> woundTypeDistribution;

        // Patient Details
        private List<PatientReportRow> records;
    }

    // ==========================================
    // AAM-06: Revenue Report DTOs
    // ==========================================
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RevenueReportRow {
        private Long invoiceId;
        private String invoiceNumber;
        private LocalDate issueDate;
        private LocalDate dueDate;
        private String patientId;
        private String patientName;
        private String treatmentType;
        private BigDecimal subtotal;
        private BigDecimal discount;
        private BigDecimal tax;
        private BigDecimal totalAmount;
        private BigDecimal amountPaid;
        private BigDecimal balanceDue;
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RevenueReportResponseDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private String branch;
        private String statusFilter;
        private LocalDateTime generatedAt;

        // Aggregated Financial Metrics
        private BigDecimal totalBilledAmount;
        private BigDecimal totalCollectedRevenue;
        private BigDecimal totalOutstandingBalance;
        private long totalInvoicesCount;
        private long paidInvoicesCount;
        private long partiallyPaidInvoicesCount;
        private long pendingInvoicesCount;
        private long cancelledInvoicesCount;
        private long refundedInvoicesCount;
        private double collectionRatePercentage;

        // Distribution
        private Map<String, BigDecimal> revenueByTreatmentType;
        private Map<String, BigDecimal> revenueByStatus;

        // Invoice Details
        private List<RevenueReportRow> records;
    }

    // ==========================================
    // AAM-06: Treatment Report DTOs
    // ==========================================
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TreatmentReportRow {
        private Long treatmentId;
        private LocalDate treatmentDate;
        private String patientId;
        private String patientName;
        private Long doctorId;
        private String doctorName;
        private String woundType;
        private String treatmentType;
        private Integer durationMinutes;
        private BigDecimal cost;
        private String outcomeStatus;
        private String clinicalNotes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TreatmentReportResponseDto {
        private LocalDate startDate;
        private LocalDate endDate;
        private String branch;
        private Long doctorId;
        private String woundType;
        private LocalDateTime generatedAt;

        // Aggregated Treatment Metrics
        private long totalTreatments;
        private BigDecimal totalTreatmentCost;
        private double averageDurationMinutes;
        private Map<String, Long> outcomeDistribution;
        private Map<String, Long> woundTypeDistribution;
        private Map<String, Long> treatmentTypeDistribution;
        private List<DoctorWorkloadDto> doctorPerformanceSummary;

        // Detailed Treatment Records
        private List<TreatmentReportRow> records;
    }
}