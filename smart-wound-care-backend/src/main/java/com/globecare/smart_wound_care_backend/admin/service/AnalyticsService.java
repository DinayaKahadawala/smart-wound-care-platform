package com.globecare.smart_wound_care_backend.admin.service;

import com.globecare.smart_wound_care_backend.admin.dto.AnalyticsDto;
import com.globecare.smart_wound_care_backend.admin.entity.*;
import com.globecare.smart_wound_care_backend.admin.repository.*;
import com.globecare.smart_wound_care_backend.patient.entity.Patient;
import com.globecare.smart_wound_care_backend.patient.entity.FollowUp;
import com.globecare.smart_wound_care_backend.patient.repository.PatientRepository;
import com.globecare.smart_wound_care_backend.patient.repository.FollowUpRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service providing clinic metrics, doctor workload analysis, reports, and
 * performance analytics.
 *
 * User Stories:
 * - AAM-06: Performance Reports (Patient, Revenue, Treatment) for Branch
 * Manager
 * - AAM-07: Executive analytics dashboard (Patient counts, Revenue stats,
 * Doctor workload)
 * - AAM-08: Export reports to CSV
 * - AAM-09: Follow-up statistics & care continuity gap analysis
 *
 * NOTE: the real Patient entity (patient.entity.Patient) only tracks
 * firstName/lastName/gender/dateOfBirth/contactNumber/createdAt — it has no
 * age, email, primaryWoundType or registeredDate fields like the original
 * module assumed. Age is derived from dateOfBirth, "registered date" uses
 * createdAt, and wound-type distribution is sourced from TreatmentRecord
 * (the only place wound type is actually tracked) instead of from Patient.
 */
@Service
public class AnalyticsService {

    private final PatientRepository patientRepository;
    private final InvoiceRepository invoiceRepository;
    private final TreatmentRecordRepository treatmentRecordRepository;
    private final FollowUpRepository followUpRepository;
    private final StaffRepository staffRepository;
    private final InvoiceApprovalRequestRepository approvalRequestRepository;
    private final PaymentRepository paymentRepository;

    public AnalyticsService(
            PatientRepository patientRepository,
            InvoiceRepository invoiceRepository,
            TreatmentRecordRepository treatmentRecordRepository,
            FollowUpRepository followUpRepository,
            StaffRepository staffRepository,
            InvoiceApprovalRequestRepository approvalRequestRepository,
            PaymentRepository paymentRepository) {
        this.patientRepository = patientRepository;
        this.invoiceRepository = invoiceRepository;
        this.treatmentRecordRepository = treatmentRecordRepository;
        this.followUpRepository = followUpRepository;
        this.staffRepository = staffRepository;
        this.approvalRequestRepository = approvalRequestRepository;
        this.paymentRepository = paymentRepository;
    }

    // ---- small helpers for the Patient date-range / age fields ----

    private LocalDateTime startOfDay(LocalDate date, LocalDate fallback) {
        return (date != null ? date : fallback).atStartOfDay();
    }

    private LocalDateTime endOfDay(LocalDate date, LocalDate fallback) {
        return (date != null ? date : fallback).atTime(23, 59, 59);
    }

    private Integer ageOf(Patient p) {
        if (p.getDateOfBirth() == null) return null;
        return Period.between(p.getDateOfBirth(), LocalDate.now()).getYears();
    }

    /**
     * Most recent wound type recorded for this patient's treatments, since the
     * real Patient entity does not track a "primary wound type" itself.
     */
    private String primaryWoundTypeFor(String patientId) {
        List<TreatmentRecord> records = treatmentRecordRepository.findByPatientIdOrderByTreatmentDateDesc(patientId);
        if (records.isEmpty() || records.get(0).getWoundType() == null) {
            return "N/A";
        }
        return records.get(0).getWoundType();
    }

    /**
     * Looks up a patient's display name/contact for enriching real FollowUp
     * records, since the real patient.entity.FollowUp only stores the
     * patientId, not a denormalized name/contact like the old demo entity did.
     */
    private Patient findPatientOrNull(String patientId) {
        if (patientId == null) return null;
        return patientRepository.findById(patientId).orElse(null);
    }

    /**
     * Best-effort doctor name lookup for a real FollowUp's doctorId (String).
     * The real workflow doesn't denormalize doctorName onto FollowUp, so this
     * tries to resolve it via Staff; falls back to a plain label if it can't.
     */
    private String doctorNameFor(String doctorId) {
        if (doctorId == null || doctorId.isBlank()) return "Unassigned";
        try {
            Long id = Long.parseLong(doctorId);
            return staffRepository.findById(id)
                    .map(Staff::getFullName)
                    .orElse("Doctor #" + doctorId);
        } catch (NumberFormatException ex) {
            return "Doctor " + doctorId;
        }
    }

    /**
     * AAM-07 & AAM-09: Get comprehensive dashboard summary metrics (default all-time/current period).
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.DashboardSummaryDto getDashboardSummary() {
        return getDashboardSummary(null, null);
    }

    /**
     * AAM-07 & AAM-09: Get comprehensive dashboard summary metrics supporting date ranges.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.DashboardSummaryDto getDashboardSummary(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);

        // 1. Daily Patient Count (Today's Patients)
        long todayReg = patientRepository.countByCreatedAtBetween(today.atStartOfDay(), today.atTime(23, 59, 59));
        long todayTreated = treatmentRecordRepository.countDistinctPatientsTreatedOn(today);
        long todayPatientsCount = Math.max(todayReg, todayTreated);

        // 2. Monthly Patient Count (This Month's Patients)
        long monthReg = patientRepository.countByCreatedAtBetween(monthStart.atStartOfDay(), monthEnd.atTime(23, 59, 59));
        long monthTreated = treatmentRecordRepository.countDistinctPatientsTreatedBetween(monthStart, monthEnd);
        long thisMonthPatientsCount = Math.max(monthReg, monthTreated);

        // Total patient cohort (filtered if dates given, or total)
        long totalPatients = (startDate != null || endDate != null)
                ? patientRepository.countByCreatedAtBetween(
                startOfDay(startDate, LocalDate.of(2000, 1, 1)),
                endOfDay(endDate, LocalDate.of(2099, 12, 31)))
                : patientRepository.count();

        // 3. Revenue Statistics (Net collected = amountPaid - totalRefunded)
        BigDecimal totalRevenue = invoiceRepository.calculateRevenueBetweenDates(startDate, endDate);
        BigDecimal totalBilled = invoiceRepository.calculateBilledBetweenDates(startDate, endDate);
        BigDecimal outstandingBalance = invoiceRepository.calculateOutstandingBalanceBetweenDates(startDate, endDate);
        if (totalRevenue == null) totalRevenue = BigDecimal.ZERO;
        if (totalBilled == null) totalBilled = BigDecimal.ZERO;
        if (outstandingBalance == null) outstandingBalance = BigDecimal.ZERO;

        double collectionRate = 0.0;
        if (totalBilled.compareTo(BigDecimal.ZERO) > 0) {
            collectionRate = totalRevenue.divide(totalBilled, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .doubleValue();
            collectionRate = Math.round(collectionRate * 10.0) / 10.0;
        }

        List<AnalyticsDto.MonthlyRevenueItem> monthlyTrends = generateMonthlyTrends();
        AnalyticsDto.RevenueSummaryDto revenueSummary = AnalyticsDto.RevenueSummaryDto.builder()
                .totalRevenue(totalRevenue)
                .outstandingBalance(outstandingBalance)
                .totalBilled(totalBilled)
                .collectionRatePercentage(collectionRate)
                .monthlyTrends(monthlyTrends)
                .build();

        // 4. Treatment Statistics
        long treatmentCount = treatmentRecordRepository.countTreatmentsBetween(startDate, endDate);

        // 5. Doctor Workload Statistics
        List<AnalyticsDto.DoctorWorkloadDto> doctorWorkloads = getDoctorWorkloads(startDate, endDate);
        double totalHours = 0.0;
        for (AnalyticsDto.DoctorWorkloadDto dw : doctorWorkloads) {
            totalHours += dw.getTotalHoursLogged();
        }
        double avgDoctorHours = !doctorWorkloads.isEmpty() ? (totalHours / doctorWorkloads.size()) : 0.0;
        avgDoctorHours = Math.round(avgDoctorHours * 10.0) / 10.0;

        // 6. Follow-Up & Care Continuity Statistics
        AnalyticsDto.FollowUpStatsDto followUpStats = getFollowUpStatistics(startDate, endDate, null, null);
        long followUpsDue = followUpRepository.countUpcomingDueFollowUps(today);
        long followUpsCompleted = followUpStats.getTotalCompleted();
        long missedFollowUps = followUpStats.getTotalMissed();

        long activeStaffCount = staffRepository.countByActive(true);
        long pendingApprovals = approvalRequestRepository.countByStatus(
                com.globecare.smart_wound_care_backend.admin.entity.InvoiceApprovalRequest.ApprovalStatus.PENDING);

        // Patient Wound Distribution Map — sourced from TreatmentRecord, since
        // wound type is only tracked per-treatment, not per-patient.
        Map<String, Long> patientWoundDistribution = new LinkedHashMap<>();
        for (Object[] row : treatmentRecordRepository.countTreatmentsByWoundTypeBetween(startDate, endDate)) {
            String woundType = (String) row[0];
            Long count = (Long) row[1];
            if (woundType != null) {
                patientWoundDistribution.put(woundType, count);
            }
        }

        // Treatment Type Distribution
        Map<String, Long> treatmentDistribution = new LinkedHashMap<>();
        List<Object[]> treatmentCounts = treatmentRecordRepository.countTreatmentsByTreatmentTypeBetween(startDate, endDate);
        for (Object[] row : treatmentCounts) {
            String type = (String) row[0];
            Long count = (Long) row[1];
            if (type != null) {
                treatmentDistribution.put(type, count);
            }
        }

        return AnalyticsDto.DashboardSummaryDto.builder()
                .startDate(startDate)
                .endDate(endDate)
                .todayPatientsCount(todayPatientsCount)
                .thisMonthPatientsCount(thisMonthPatientsCount)
                .totalRevenue(totalRevenue)
                .totalTreatments(treatmentCount)
                .activeDoctorsCount(doctorWorkloads.size())
                .followUpsDue(followUpsDue)
                .followUpsCompleted(followUpsCompleted)
                .missedFollowUps(missedFollowUps)
                .patientCount(totalPatients)
                .revenue(revenueSummary)
                .doctorWorkload(doctorWorkloads)
                .followUpStatistics(followUpStats)
                .treatmentCount(treatmentCount)
                .doctorWorkloadAvgHours(avgDoctorHours)
                .activeStaffCount(activeStaffCount)
                .pendingApprovalsCount(pendingApprovals)
                .careContinuityRate(followUpStats.getCareContinuityRatePercentage())
                .patientWoundDistribution(patientWoundDistribution)
                .treatmentDistribution(treatmentDistribution)
                .build();
    }

    /**
     * AAM-07: Get doctor workload breakdown calculated from actual
     * treatment/procedure records (all-time).
     */
    @Transactional(readOnly = true)
    public List<AnalyticsDto.DoctorWorkloadDto> getDoctorWorkloads() {
        return getDoctorWorkloads(null, null);
    }

    /**
     * AAM-07: Get doctor workload breakdown calculated from actual
     * treatment/procedure records within a specific date range.
     */
    @Transactional(readOnly = true)
    public List<AnalyticsDto.DoctorWorkloadDto> getDoctorWorkloads(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);
        List<Object[]> summary = treatmentRecordRepository.getDoctorWorkloadSummaryBetween(startDate, endDate);
        List<AnalyticsDto.DoctorWorkloadDto> result = new ArrayList<>();

        for (Object[] row : summary) {
            Long doctorId = (Long) row[0];
            String doctorName = (String) row[1];
            Long count = (Long) row[2];
            Number durationMinutes = (Number) row[3];
            BigDecimal revenue = (BigDecimal) row[4];

            double hours = (durationMinutes != null ? durationMinutes.doubleValue() : 0.0) / 60.0;
            result.add(AnalyticsDto.DoctorWorkloadDto.builder()
                    .doctorId(doctorId != null ? doctorId : 1L)
                    .doctorName(doctorName != null ? doctorName : "Dr. Specialist")
                    .specialization("Wound Care Specialist")
                    .treatmentsConducted(count != null ? count : 0L)
                    .totalHoursLogged(Math.round(hours * 10.0) / 10.0)
                    .revenueGenerated(revenue != null ? revenue : BigDecimal.ZERO)
                    .status(resolveDoctorStatus(doctorId))
                    .build());
        }

        return result;
    }

    /**
     * Resolves a doctor's real active/inactive status from the staff_members
     * table. The workload DTO previously hardcoded "Active" for every
     * doctor regardless of their actual Staff.active flag; this looks it
     * up for real, so a deactivated doctor's historical workload rows show
     * "Inactive" instead of a fake constant.
     */
    private String resolveDoctorStatus(Long doctorId) {
        if (doctorId == null) {
            return "Unknown";
        }
        return staffRepository.findById(doctorId)
                .map(staff -> staff.isActive() ? "Active" : "Inactive")
                .orElse("Unknown");
    }

    /**
     * AAM-09: Get follow-up statistics and care continuity gap analysis.
     *
     * Rewired onto the real patient.entity.FollowUp / patient.repository.FollowUpRepository
     * (doctor-creates / receptionist-schedules workflow), replacing the old
     * disconnected demo admin.entity.FollowUp table that was never populated.
     * The real entity's status is a plain String with values "PENDING",
     * "SCHEDULED", "COMPLETED", "MISSED" (no "CANCELLED" state exists in the
     * real workflow), and it has no gapReason/patientName/doctorName/woundType
     * fields, so those are either enriched via lookups or left unset rather
     * than fabricated.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.FollowUpStatsDto getFollowUpStatistics(LocalDate start, LocalDate end, String branch,
                                                               Long doctorId) {
        validateDateRange(start, end);

        String doctorIdStr = doctorId != null ? String.valueOf(doctorId) : null;
        List<FollowUp> followUps = followUpRepository.findFilteredFollowUps(start, end, doctorIdStr, null);

        long pending = 0;
        long scheduled = 0;
        long completed = 0;
        long missed = 0;

        Map<String, Long> gapReasons = new LinkedHashMap<>();
        List<AnalyticsDto.MissedFollowUpItem> missedItems = new ArrayList<>();

        for (FollowUp f : followUps) {
            String status = f.getStatus() != null ? f.getStatus().toUpperCase() : "";
            switch (status) {
                case "PENDING":
                    pending++;
                    break;
                case "SCHEDULED":
                    scheduled++;
                    break;
                case "COMPLETED":
                    completed++;
                    break;
                case "MISSED":
                    missed++;
                    Patient patient = findPatientOrNull(f.getPatientId());
                    String reason = f.getMissedReason();
                    if (reason != null && !reason.isBlank()) {
                        gapReasons.merge(reason, 1L, Long::sum);
                    }
                    missedItems.add(AnalyticsDto.MissedFollowUpItem.builder()
                            .followUpId(f.getId())
                            .patientId(f.getPatientId())
                            .patientName(patient != null ? (patient.getFirstName() + " " + patient.getLastName()) : "Unknown Patient")
                            .contactNumber(patient != null ? patient.getContactNumber() : null)
                            .doctorName(doctorNameFor(f.getDoctorId()))
                            .woundType(primaryWoundTypeFor(f.getPatientId()))
                            .scheduledDate(f.getDueDate())
                            .gapReason(f.getMissedReason())
                            .notes(f.getNotes())
                            .build());
                    break;
                default:
                    // unrecognized/legacy status value — not counted in any bucket
                    break;
            }
        }

        // The real workflow has no "cancelled" follow-up state.
        long cancelled = 0;
        // Rate is measured over follow-ups whose outcome is known (completed vs missed/cancelled);
        // upcoming pending/scheduled follow-ups are not counted against continuity.
        long resolved = completed + missed + cancelled;
        double continuityRate = resolved > 0 ? ((double) completed / resolved) * 100.0 : 0.0;
        continuityRate = Math.round(continuityRate * 10.0) / 10.0;

        return AnalyticsDto.FollowUpStatsDto.builder()
                .startDate(start)
                .endDate(end)
                .branch(branch != null ? branch : "ALL")
                .doctorId(doctorId)
                .totalScheduled(pending + scheduled)
                .totalCompleted(completed)
                .totalMissed(missed)
                .totalCancelled(cancelled)
                .careContinuityRatePercentage(continuityRate)
                .gapReasonBreakdown(gapReasons)
                .recentMissedFollowUps(missedItems)
                .build();
    }

    /**
     * AAM-06: Generate Comprehensive Patient Report with Statistical Aggregations.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.PatientReportResponseDto generatePatientReport(LocalDate start, LocalDate end, String branch) {
        validateDateRange(start, end);

        List<Patient> patients = patientRepository.findByCreatedAtBetween(
                startOfDay(start, LocalDate.of(2000, 1, 1)),
                endOfDay(end, LocalDate.of(2099, 12, 31)));

        long totalPatients = patients.size();
        double avgAge = 0.0;
        if (totalPatients > 0) {
            double totalAge = patients.stream()
                    .map(this::ageOf)
                    .filter(Objects::nonNull)
                    .mapToInt(Integer::intValue)
                    .sum();
            long countWithAge = patients.stream().filter(p -> ageOf(p) != null).count();
            if (countWithAge > 0) {
                avgAge = Math.round((totalAge / countWithAge) * 10.0) / 10.0;
            }
        }

        // Gender Distribution
        Map<String, Long> genderDistribution = patients.stream()
                .filter(p -> p.getGender() != null && !p.getGender().isBlank())
                .collect(Collectors.groupingBy(Patient::getGender, Collectors.counting()));

        // Wound Type Distribution — sourced from TreatmentRecord (Patient itself
        // doesn't track a wound type).
        Map<String, Long> woundDistribution = new LinkedHashMap<>();
        for (Object[] row : treatmentRecordRepository.countTreatmentsByWoundTypeBetween(start, end)) {
            if (row[0] != null) woundDistribution.put((String) row[0], (Long) row[1]);
        }

        // Map detailed records
        List<AnalyticsDto.PatientReportRow> records = patients.stream()
                .map(p -> AnalyticsDto.PatientReportRow.builder()
                        .id(p.getPatientId())
                        .patientIdentifier(p.getPatientId())
                        .fullName(p.getFirstName() + " " + p.getLastName())
                        .gender(p.getGender())
                        .age(ageOf(p))
                        .contactNumber(p.getContactNumber())
                        .email(null) // real Patient entity has no email field
                        .primaryWoundType(primaryWoundTypeFor(p.getPatientId()))
                        .registeredDate(p.getCreatedAt() != null ? p.getCreatedAt().toLocalDate() : null)
                        .build())
                .collect(Collectors.toList());

        return AnalyticsDto.PatientReportResponseDto.builder()
                .startDate(start)
                .endDate(end)
                .branch("ALL")
                .generatedAt(LocalDateTime.now())
                .totalPatients(totalPatients)
                .averageAge(avgAge)
                .genderDistribution(genderDistribution)
                .woundTypeDistribution(woundDistribution)
                .records(records)
                .build();
    }

    /**
     * AAM-06: Generate Revenue & Billing Report with Financial Aggregations.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.RevenueReportResponseDto generateRevenueReport(LocalDate start, LocalDate end, String branch,
                                                                       Invoice.InvoiceStatus status) {
        validateDateRange(start, end);

        List<Invoice> invoices = invoiceRepository.findFilteredInvoices(start, end, status);

        BigDecimal totalBilled = BigDecimal.ZERO;
        BigDecimal totalCollected = BigDecimal.ZERO;
        BigDecimal totalBalance = BigDecimal.ZERO;

        long paidCount = 0;
        long partPaidCount = 0;
        long pendingCount = 0;
        long cancelledCount = 0;
        long refundedCount = 0;

        Map<String, BigDecimal> revenueByTreatment = new HashMap<>();
        Map<String, BigDecimal> revenueByStatus = new HashMap<>();

        for (Invoice inv : invoices) {
            if (inv.getStatus() != Invoice.InvoiceStatus.CANCELLED) {
                totalBilled = totalBilled.add(inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO);
                totalCollected = totalCollected
                        .add(inv.getAmountPaid() != null ? inv.getAmountPaid() : BigDecimal.ZERO);
                if (inv.getStatus() != Invoice.InvoiceStatus.REFUNDED) {
                    totalBalance = totalBalance
                            .add(inv.getBalanceDue() != null ? inv.getBalanceDue() : BigDecimal.ZERO);
                }
            }

            switch (inv.getStatus()) {
                case PAID:
                    paidCount++;
                    break;
                case PARTIALLY_PAID:
                    partPaidCount++;
                    break;
                case ISSUED:
                case PENDING_APPROVAL:
                    pendingCount++;
                    break;
                case CANCELLED:
                    cancelledCount++;
                    break;
                case REFUNDED:
                    refundedCount++;
                    break;
            }

            String treatment = inv.getTreatmentType() != null ? inv.getTreatmentType() : "Standard Wound Care";
            BigDecimal currTreatmentRev = revenueByTreatment.getOrDefault(treatment, BigDecimal.ZERO);
            revenueByTreatment.put(treatment,
                    currTreatmentRev.add(inv.getAmountPaid() != null ? inv.getAmountPaid() : BigDecimal.ZERO));

            String statusKey = inv.getStatus().name();
            BigDecimal currStatusRev = revenueByStatus.getOrDefault(statusKey, BigDecimal.ZERO);
            revenueByStatus.put(statusKey,
                    currStatusRev.add(inv.getTotalAmount() != null ? inv.getTotalAmount() : BigDecimal.ZERO));
        }

        double collectionRate = 0.0;
        if (totalBilled.compareTo(BigDecimal.ZERO) > 0) {
            collectionRate = totalCollected.divide(totalBilled, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .doubleValue();
            collectionRate = Math.round(collectionRate * 10.0) / 10.0;
        }

        List<AnalyticsDto.RevenueReportRow> records = invoices.stream()
                .map(i -> AnalyticsDto.RevenueReportRow.builder()
                        .invoiceId(i.getId())
                        .invoiceNumber(i.getInvoiceNumber())
                        .issueDate(i.getIssueDate())
                        .dueDate(i.getDueDate())
                        .patientId(i.getPatientId())
                        .patientName(i.getPatientName())
                        .treatmentType(i.getTreatmentType())
                        .subtotal(i.getSubtotal())
                        .discount(i.getDiscount())
                        .tax(i.getTax())
                        .totalAmount(i.getTotalAmount())
                        .amountPaid(i.getAmountPaid())
                        .balanceDue(i.getBalanceDue())
                        .status(i.getStatus().name())
                        .build())
                .collect(Collectors.toList());

        return AnalyticsDto.RevenueReportResponseDto.builder()
                .startDate(start)
                .endDate(end)
                .branch(branch != null ? branch : "ALL")
                .statusFilter(status != null ? status.name() : "ALL")
                .generatedAt(LocalDateTime.now())
                .totalBilledAmount(totalBilled)
                .totalCollectedRevenue(totalCollected)
                .totalOutstandingBalance(totalBalance)
                .totalInvoicesCount(invoices.size())
                .paidInvoicesCount(paidCount)
                .partiallyPaidInvoicesCount(partPaidCount)
                .pendingInvoicesCount(pendingCount)
                .cancelledInvoicesCount(cancelledCount)
                .refundedInvoicesCount(refundedCount)
                .collectionRatePercentage(collectionRate)
                .revenueByTreatmentType(revenueByTreatment)
                .revenueByStatus(revenueByStatus)
                .records(records)
                .build();
    }

    /**
     * AAM-06: Generate Clinical Treatment Report with Outcome Statistics.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.TreatmentReportResponseDto generateTreatmentReport(
            LocalDate start,
            LocalDate end,
            String branch,
            Long doctorId,
            String woundType) {
        validateDateRange(start, end);

        List<TreatmentRecord> treatments = treatmentRecordRepository.findFilteredTreatments(
                start, end, doctorId, (woundType != null && !woundType.equalsIgnoreCase("ALL")) ? woundType : null);

        long totalTreatments = treatments.size();
        BigDecimal totalCost = BigDecimal.ZERO;
        double totalDuration = 0.0;
        int durationCount = 0;

        Map<String, Long> outcomeDistribution = new HashMap<>();
        Map<String, Long> woundDistribution = new HashMap<>();
        Map<String, Long> treatmentTypeDistribution = new HashMap<>();
        Map<String, DoctorPerformanceAccumulator> docMap = new HashMap<>();

        for (TreatmentRecord t : treatments) {
            if (t.getCost() != null) {
                totalCost = totalCost.add(t.getCost());
            }
            if (t.getDurationMinutes() != null && t.getDurationMinutes() > 0) {
                totalDuration += t.getDurationMinutes();
                durationCount++;
            }

            if (t.getOutcomeStatus() != null && !t.getOutcomeStatus().isBlank()) {
                outcomeDistribution.put(t.getOutcomeStatus(),
                        outcomeDistribution.getOrDefault(t.getOutcomeStatus(), 0L) + 1);
            }
            if (t.getWoundType() != null && !t.getWoundType().isBlank()) {
                woundDistribution.put(t.getWoundType(), woundDistribution.getOrDefault(t.getWoundType(), 0L) + 1);
            }
            if (t.getTreatmentType() != null && !t.getTreatmentType().isBlank()) {
                treatmentTypeDistribution.put(t.getTreatmentType(),
                        treatmentTypeDistribution.getOrDefault(t.getTreatmentType(), 0L) + 1);
            }

            String docName = t.getDoctorName() != null ? t.getDoctorName() : "Doctor #" + t.getDoctorId();
            DoctorPerformanceAccumulator acc = docMap.computeIfAbsent(docName,
                    k -> new DoctorPerformanceAccumulator(t.getDoctorId(), docName));
            acc.count++;
            acc.durationMinutes += (t.getDurationMinutes() != null ? t.getDurationMinutes() : 0);
            acc.revenue = acc.revenue.add(t.getCost() != null ? t.getCost() : BigDecimal.ZERO);
        }

        double avgDuration = durationCount > 0 ? (totalDuration / durationCount) : 0.0;
        avgDuration = Math.round(avgDuration * 10.0) / 10.0;

        List<AnalyticsDto.DoctorWorkloadDto> doctorSummaries = docMap.values().stream()
                .map(d -> AnalyticsDto.DoctorWorkloadDto.builder()
                        .doctorId(d.doctorId != null ? d.doctorId : 1L)
                        .doctorName(d.doctorName)
                        .specialization("Wound Care Specialist")
                        .treatmentsConducted(d.count)
                        .totalHoursLogged(Math.round((d.durationMinutes / 60.0) * 10.0) / 10.0)
                        .revenueGenerated(d.revenue)
                        .status(resolveDoctorStatus(d.doctorId))
                        .build())
                .collect(Collectors.toList());

        List<AnalyticsDto.TreatmentReportRow> records = treatments.stream()
                .map(t -> AnalyticsDto.TreatmentReportRow.builder()
                        .treatmentId(t.getId())
                        .treatmentDate(t.getTreatmentDate())
                        .patientId(t.getPatientId())
                        .patientName(t.getPatientName())
                        .doctorId(t.getDoctorId())
                        .doctorName(t.getDoctorName())
                        .woundType(t.getWoundType())
                        .treatmentType(t.getTreatmentType())
                        .durationMinutes(t.getDurationMinutes())
                        .cost(t.getCost())
                        .outcomeStatus(t.getOutcomeStatus())
                        .clinicalNotes(t.getClinicalNotes())
                        .build())
                .collect(Collectors.toList());

        return AnalyticsDto.TreatmentReportResponseDto.builder()
                .startDate(start)
                .endDate(end)
                .branch(branch != null ? branch : "ALL")
                .doctorId(doctorId)
                .woundType(woundType != null ? woundType : "ALL")
                .generatedAt(LocalDateTime.now())
                .totalTreatments(totalTreatments)
                .totalTreatmentCost(totalCost)
                .averageDurationMinutes(avgDuration)
                .outcomeDistribution(outcomeDistribution)
                .woundTypeDistribution(woundDistribution)
                .treatmentTypeDistribution(treatmentTypeDistribution)
                .doctorPerformanceSummary(doctorSummaries)
                .records(records)
                .build();
    }

    /**
     * AAM-08: Export reports to CSV string.
     */
    public String exportReportToCsv(String reportType, LocalDate start, LocalDate end, String branch) {
        StringBuilder csv = new StringBuilder();

        switch (reportType.toUpperCase()) {
            case "PATIENT":
                csv.append(
                        "Patient ID,Full Name,Gender,Age,Contact Number,Primary Wound Type,Registered Date\n");
                var patientReport = generatePatientReport(start, end, branch);
                for (AnalyticsDto.PatientReportRow r : patientReport.getRecords()) {
                    csv.append(String.format("\"%s\",\"%s\",\"%s\",%s,\"%s\",\"%s\",\"%s\"\n",
                            r.getPatientIdentifier(), r.getFullName(), r.getGender(),
                            r.getAge() != null ? r.getAge() : "N/A",
                            r.getContactNumber(), r.getPrimaryWoundType(), r.getRegisteredDate()));
                }
                break;

            case "REVENUE":
                csv.append(
                        "Invoice No,Issue Date,Patient Name,Treatment Type,Total Amount,Amount Paid,Balance Due,Status\n");
                var revenueReport = generateRevenueReport(start, end, branch, null);
                for (AnalyticsDto.RevenueReportRow r : revenueReport.getRecords()) {
                    csv.append(String.format("\"%s\",\"%s\",\"%s\",\"%s\",%.2f,%.2f,%.2f,\"%s\"\n",
                            r.getInvoiceNumber(), r.getIssueDate(), r.getPatientName(), r.getTreatmentType(),
                            r.getTotalAmount(), r.getAmountPaid(), r.getBalanceDue(), r.getStatus()));
                }
                break;

            case "TREATMENT":
                csv.append(
                        "Treatment ID,Treatment Date,Patient Name,Doctor Name,Wound Type,Treatment Type,Duration (min),Cost,Outcome\n");
                var treatmentReport = generateTreatmentReport(start, end, branch, null, null);
                for (AnalyticsDto.TreatmentReportRow r : treatmentReport.getRecords()) {
                    csv.append(String.format("%d,\"%s\",\"%s\",\"%s\",\"%s\",\"%s\",%s,%.2f,\"%s\"\n",
                            r.getTreatmentId(), r.getTreatmentDate(), r.getPatientName(), r.getDoctorName(),
                            r.getWoundType(), r.getTreatmentType(),
                            r.getDurationMinutes() != null ? r.getDurationMinutes() : 0,
                            r.getCost() != null ? r.getCost() : BigDecimal.ZERO,
                            r.getOutcomeStatus() != null ? r.getOutcomeStatus() : "N/A"));
                }
                break;

            default:
                throw new IllegalArgumentException("Unknown report type: " + reportType);
        }

        return csv.toString();
    }

    /**
     * Dedicated Patient Analytics method with daily and monthly volume trends.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.PatientAnalyticsDto getPatientAnalytics(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);

        long todayReg = patientRepository.countByCreatedAtBetween(today.atStartOfDay(), today.atTime(23, 59, 59));
        long todayTreated = treatmentRecordRepository.countDistinctPatientsTreatedOn(today);
        long todayCount = Math.max(todayReg, todayTreated);

        long monthReg = patientRepository.countByCreatedAtBetween(monthStart.atStartOfDay(), monthEnd.atTime(23, 59, 59));
        long monthTreated = treatmentRecordRepository.countDistinctPatientsTreatedBetween(monthStart, monthEnd);
        long thisMonthCount = Math.max(monthReg, monthTreated);

        long totalCount = (startDate != null || endDate != null)
                ? patientRepository.countByCreatedAtBetween(
                startOfDay(startDate, LocalDate.of(2000, 1, 1)),
                endOfDay(endDate, LocalDate.of(2099, 12, 31)))
                : patientRepository.count();

        // Daily Trends for past 14 days (or in specified range up to 31 days)
        LocalDate trendStart = (startDate != null) ? startDate : today.minusDays(13);
        LocalDate trendEnd = (endDate != null) ? endDate : today;

        List<Patient> patientsInTrendRange = patientRepository.findByCreatedAtBetween(
                trendStart.atStartOfDay(), trendEnd.atTime(23, 59, 59));
        Map<LocalDate, Long> dailyRegMap = patientsInTrendRange.stream()
                .filter(p -> p.getCreatedAt() != null)
                .collect(Collectors.groupingBy(p -> p.getCreatedAt().toLocalDate(), Collectors.counting()));

        Map<LocalDate, Long> dailyTreatedMap = new HashMap<>();
        List<Object[]> treatedDaily = treatmentRecordRepository.countDailyTreatedPatients(trendStart, trendEnd);
        for (Object[] t : treatedDaily) {
            dailyTreatedMap.put((LocalDate) t[0], (Long) t[1]);
        }

        List<AnalyticsDto.PatientDailyCountItem> dailyTrends = new ArrayList<>();
        LocalDate curr = trendStart;
        while (!curr.isAfter(trendEnd) && dailyTrends.size() < 31) {
            dailyTrends.add(AnalyticsDto.PatientDailyCountItem.builder()
                    .date(curr)
                    .registeredCount(dailyRegMap.getOrDefault(curr, 0L))
                    .treatedCount(dailyTreatedMap.getOrDefault(curr, 0L))
                    .build());
            curr = curr.plusDays(1);
        }

        // Monthly Trends for past 6 months
        DateTimeFormatter mFormatter = DateTimeFormatter.ofPattern("MMM yyyy");
        List<AnalyticsDto.PatientMonthlyCountItem> monthlyTrends = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            LocalDate mStart = today.minusMonths(i).withDayOfMonth(1);
            LocalDate mEnd = mStart.plusMonths(1).minusDays(1);
            long reg = patientRepository.countByCreatedAtBetween(mStart.atStartOfDay(), mEnd.atTime(23, 59, 59));
            long treated = treatmentRecordRepository.countDistinctPatientsTreatedBetween(mStart, mEnd);
            monthlyTrends.add(AnalyticsDto.PatientMonthlyCountItem.builder()
                    .month(mStart.format(mFormatter))
                    .registeredCount(reg)
                    .treatedCount(treated)
                    .build());
        }

        // Wound distribution — sourced from TreatmentRecord (Patient doesn't track wound type)
        Map<String, Long> woundDist = new LinkedHashMap<>();
        for (Object[] row : treatmentRecordRepository.countTreatmentsByWoundTypeBetween(startDate, endDate)) {
            if (row[0] != null) woundDist.put((String) row[0], (Long) row[1]);
        }

        // Gender distribution — Patient does track gender directly
        Map<String, Long> genderDist = new LinkedHashMap<>();
        for (Object[] row : patientRepository.countPatientsByGender()) {
            if (row[0] != null) genderDist.put((String) row[0], (Long) row[1]);
        }

        List<Patient> patients = patientRepository.findByCreatedAtBetween(
                startOfDay(startDate, LocalDate.of(2000, 1, 1)),
                endOfDay(endDate, LocalDate.of(2099, 12, 31)));
        double avgAge = 0.0;
        if (!patients.isEmpty()) {
            double sumAge = patients.stream().map(this::ageOf).filter(Objects::nonNull).mapToInt(Integer::intValue).sum();
            long countAge = patients.stream().filter(p -> ageOf(p) != null).count();
            if (countAge > 0) {
                avgAge = Math.round((sumAge / countAge) * 10.0) / 10.0;
            }
        }

        return AnalyticsDto.PatientAnalyticsDto.builder()
                .startDate(startDate)
                .endDate(endDate)
                .todayCount(todayCount)
                .thisMonthCount(thisMonthCount)
                .totalCount(totalCount)
                .averageAge(avgAge)
                .dailyTrends(dailyTrends)
                .monthlyTrends(monthlyTrends)
                .woundTypeDistribution(woundDist)
                .genderDistribution(genderDist)
                .build();
    }

    /**
     * Dedicated Revenue Analytics method with financial breakdown and net refund adjustments.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.RevenueAnalyticsDto getRevenueAnalytics(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);

        BigDecimal totalRevenue = invoiceRepository.calculateRevenueBetweenDates(startDate, endDate);
        BigDecimal totalBilled = invoiceRepository.calculateBilledBetweenDates(startDate, endDate);
        BigDecimal outstandingBalance = invoiceRepository.calculateOutstandingBalanceBetweenDates(startDate, endDate);
        BigDecimal totalRefunded = invoiceRepository.calculateRefundedBetweenDates(startDate, endDate);

        if (totalRevenue == null) totalRevenue = BigDecimal.ZERO;
        if (totalBilled == null) totalBilled = BigDecimal.ZERO;
        if (outstandingBalance == null) outstandingBalance = BigDecimal.ZERO;
        if (totalRefunded == null) totalRefunded = BigDecimal.ZERO;

        double collectionRate = 0.0;
        if (totalBilled.compareTo(BigDecimal.ZERO) > 0) {
            collectionRate = totalRevenue.divide(totalBilled, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .doubleValue();
            collectionRate = Math.round(collectionRate * 10.0) / 10.0;
        }

        long totalInvoices = invoiceRepository.countInvoicesBetween(startDate, endDate);
        long paidInvoices = invoiceRepository.countInvoicesByStatusBetween(Invoice.InvoiceStatus.PAID, startDate, endDate);
        long pendingInvoices = invoiceRepository.countInvoicesByStatusBetween(Invoice.InvoiceStatus.ISSUED, startDate, endDate);

        Map<String, BigDecimal> revByTreatment = new LinkedHashMap<>();
        for (Object[] row : invoiceRepository.findRevenueByTreatmentTypeBetween(startDate, endDate)) {
            String type = (String) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            if (type != null) revByTreatment.put(type, amount != null ? amount : BigDecimal.ZERO);
        }

        LocalDateTime startDt = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDt = endDate != null ? endDate.atTime(23, 59, 59) : null;
        Map<String, BigDecimal> revByMethod = new LinkedHashMap<>();
        for (Object[] row : paymentRepository.findRevenueGroupedByPaymentMethodBetween(startDt, endDt)) {
            Payment.PaymentMethod method = (Payment.PaymentMethod) row[0];
            BigDecimal amount = (BigDecimal) row[1];
            if (method != null) revByMethod.put(method.name(), amount != null ? amount : BigDecimal.ZERO);
        }

        Map<String, BigDecimal> revByStatus = new LinkedHashMap<>();
        for (Object[] row : invoiceRepository.findRevenueByStatusBetween(startDate, endDate)) {
            Invoice.InvoiceStatus status = (Invoice.InvoiceStatus) row[0];
            BigDecimal amount = (BigDecimal) row[2];
            if (status != null) revByStatus.put(status.name(), amount != null ? amount : BigDecimal.ZERO);
        }

        List<AnalyticsDto.MonthlyRevenueItem> monthlyTrends = generateMonthlyTrends();

        return AnalyticsDto.RevenueAnalyticsDto.builder()
                .startDate(startDate)
                .endDate(endDate)
                .totalRevenue(totalRevenue)
                .totalBilled(totalBilled)
                .outstandingBalance(outstandingBalance)
                .totalRefunded(totalRefunded)
                .collectionRatePercentage(collectionRate)
                .totalInvoices(totalInvoices)
                .paidInvoicesCount(paidInvoices)
                .pendingInvoicesCount(pendingInvoices)
                .revenueByTreatmentType(revByTreatment)
                .revenueByPaymentMethod(revByMethod)
                .revenueByStatus(revByStatus)
                .monthlyTrends(monthlyTrends)
                .build();
    }

    /**
     * Dedicated Treatment Analytics method with clinical outcome distributions and averages.
     */
    @Transactional(readOnly = true)
    public AnalyticsDto.TreatmentAnalyticsDto getTreatmentAnalytics(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);

        long totalTreatments = treatmentRecordRepository.countTreatmentsBetween(startDate, endDate);
        Double avgDuration = treatmentRecordRepository.calculateAverageDurationBetween(startDate, endDate);
        BigDecimal totalCost = treatmentRecordRepository.calculateTotalCostBetween(startDate, endDate);

        Map<String, Long> outcomeDist = new LinkedHashMap<>();
        for (Object[] row : treatmentRecordRepository.countTreatmentsByOutcomeBetween(startDate, endDate)) {
            if (row[0] != null) outcomeDist.put((String) row[0], (Long) row[1]);
        }

        Map<String, Long> woundDist = new LinkedHashMap<>();
        for (Object[] row : treatmentRecordRepository.countTreatmentsByWoundTypeBetween(startDate, endDate)) {
            if (row[0] != null) woundDist.put((String) row[0], (Long) row[1]);
        }

        Map<String, Long> typeDist = new LinkedHashMap<>();
        for (Object[] row : treatmentRecordRepository.countTreatmentsByTreatmentTypeBetween(startDate, endDate)) {
            if (row[0] != null) typeDist.put((String) row[0], (Long) row[1]);
        }

        List<AnalyticsDto.DoctorWorkloadDto> workloads = getDoctorWorkloads(startDate, endDate);

        return AnalyticsDto.TreatmentAnalyticsDto.builder()
                .startDate(startDate)
                .endDate(endDate)
                .totalTreatments(totalTreatments)
                .averageDurationMinutes(avgDuration != null ? Math.round(avgDuration * 10.0) / 10.0 : 0.0)
                .totalCost(totalCost != null ? totalCost : BigDecimal.ZERO)
                .outcomeDistribution(outcomeDist)
                .woundTypeDistribution(woundDist)
                .treatmentTypeDistribution(typeDist)
                .doctorWorkload(workloads)
                .build();
    }

    private void validateDateRange(LocalDate start, LocalDate end) {
        if (start != null && end != null && start.isAfter(end)) {
            throw new IllegalArgumentException(
                    "Invalid date range: startDate (" + start + ") cannot be after endDate (" + end + ").");
        }
    }

    private List<AnalyticsDto.MonthlyRevenueItem> generateMonthlyTrends() {
        List<AnalyticsDto.MonthlyRevenueItem> trends = new ArrayList<>();
        LocalDate now = LocalDate.now();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM yyyy");

        for (int i = 5; i >= 0; i--) {
            LocalDate monthStart = now.minusMonths(i).withDayOfMonth(1);
            LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);
            BigDecimal rev = invoiceRepository.calculateRevenueBetweenDates(monthStart, monthEnd);
            long patientCount = patientRepository.findByCreatedAtBetween(
                    monthStart.atStartOfDay(), monthEnd.atTime(23, 59, 59)).size();

            trends.add(AnalyticsDto.MonthlyRevenueItem.builder()
                    .month(monthStart.format(formatter))
                    .revenue(rev != null ? rev : BigDecimal.ZERO)
                    .patientCount(patientCount)
                    .build());
        }
        return trends;
    }

    private static class DoctorPerformanceAccumulator {
        Long doctorId;
        String doctorName;
        long count = 0;
        long durationMinutes = 0;
        BigDecimal revenue = BigDecimal.ZERO;

        DoctorPerformanceAccumulator(Long doctorId, String doctorName) {
            this.doctorId = doctorId;
            this.doctorName = doctorName;
        }
    }
}