// Thin adapter over modules/admin/api/adminApi.js.
//
// The Epic 4 admin pages (StaffManagementPage, BillingManagementPage,
// ReportsPage, AnalyticsDashboardPage) were written against an `apiClient`
// object that took object-shaped params and returned the *unwrapped*
// ApiResponse body directly (so callers can do `res.success` / `res.data`),
// throwing a plain Error with `.message` set on failure.
//
// adminApi.js (already correct, built on axiosInstance/axios) returns the
// raw axios response instead, so this file bridges the two: every method
// here calls the matching adminApi function and unwraps `response.data`.
//
// This file does not talk to the backend directly — it exists purely to
// match the calling convention the 4 admin pages already use, without
// having to rewrite every page.

import * as adminApi from '../../modules/admin/api/adminApi';
import * as profileApi from './profileApi';

function unwrap(promise) {
    return promise
        .then((response) => response.data)
        .catch((err) => {
            const message =
                err.response?.data?.message ||
                err.message ||
                'Request failed. Please try again.';
            const wrapped = new Error(message);
            wrapped.response = err.response;
            throw wrapped;
        });
}

// Blob-returning calls (CSV export) skip the ApiResponse unwrap — the
// response body IS the file, not a { success, data } envelope.
function downloadBlob(promise, filenameHint) {
    return promise
        .then((response) => {
            const blob = new Blob([response.data], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filenameHint || 'report.csv';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            return true;
        })
        .catch((err) => {
            const message =
                err.response?.data?.message || err.message || 'Export failed.';
            throw new Error(message);
        });
}

export const apiClient = {
    // ===== Auth =====
    login: (data) => unwrap(adminApi.login(data)),
    logout: () => unwrap(adminApi.logout()),

    // ===== My Profile (self-service, every role) =====
    getMyProfile: () => unwrap(profileApi.getMyProfile()),
    updateMyProfile: (data) => unwrap(profileApi.updateMyProfile(data)),
    changeMyPassword: (data) => unwrap(profileApi.changeMyPassword(data)),

    // ===== Staff Management (AAM-02, AAM-05) =====
    getStaffList: (params = {}) => unwrap(adminApi.getAllStaff(params.role, params.active)),
    getStaffById: (id) => unwrap(adminApi.getStaffById(id)),
    createStaff: (data) => unwrap(adminApi.createStaff(data)),
    updateStaff: (id, data) => unwrap(adminApi.updateStaff(id, data)),
    deactivateStaff: (id) => unwrap(adminApi.deactivateStaff(id)),
    activateStaff: (id) => unwrap(adminApi.activateStaff(id)),
    deleteStaff: (id) => unwrap(adminApi.deleteStaff(id)),

    // ===== Billing / Invoices / Payments / Refunds (AAM-03, AAM-04) =====
    getBillingPatients: () => unwrap(adminApi.getPatientsForBilling()),
    getBillingDoctors: () => unwrap(adminApi.getDoctorsForBilling()),
    getBillingTreatments: (patientId) => unwrap(adminApi.getTreatmentsForBilling(patientId)),
    createTreatmentRecord: (data) => unwrap(adminApi.createTreatmentRecord(data)),
    getBillingFollowUps: (patientId) => unwrap(adminApi.getFollowUpsForBilling(patientId)),
    getInvoices: (params = {}) => unwrap(adminApi.getAllInvoices(params.status)),
    getInvoiceById: (id) => unwrap(adminApi.getInvoiceById(id)),
    createInvoice: (data) => unwrap(adminApi.createInvoice(data)),
    recordPayment: (invoiceId, data) => unwrap(adminApi.recordPayment(invoiceId, data)),
    editPayment: (paymentId, data) => unwrap(adminApi.editPayment(paymentId, data)),
    getInvoicePayments: (invoiceId) => unwrap(adminApi.getPaymentsByInvoice(invoiceId)),
    getInvoiceRefunds: (invoiceId) => unwrap(adminApi.getRefundsByInvoice(invoiceId)),
    getAllRefunds: () => unwrap(adminApi.getAllRefunds()),
    processDirectRefund: (invoiceId, data) => unwrap(adminApi.processDirectRefund(invoiceId, data)),
    getInvoiceAuditTrail: (invoiceId) => unwrap(adminApi.getAuditLogsByInvoice(invoiceId)),
    getAllAuditLogs: () => unwrap(adminApi.getAllAuditLogs()),

    // ===== Approvals (AAM-04) =====
    submitApprovalRequest: (data) => unwrap(adminApi.submitApprovalRequest(data)),
    getApprovalRequests: (params = {}) => unwrap(adminApi.getApprovalRequests(params.status, params.search)),
    getApprovalById: (id) => unwrap(adminApi.getApprovalById(id)),
    decideApproval: (id, data) => unwrap(adminApi.processApprovalDecision(id, data)),

    // ===== Analytics & Dashboard (AAM-06, AAM-07, AAM-09) =====
    getDashboardSummary: (params = {}) => unwrap(adminApi.getDashboardSummary(params.startDate, params.endDate)),
    getPatientAnalytics: (params = {}) => unwrap(adminApi.getPatientsAnalytics(params.startDate, params.endDate)),
    getRevenueAnalytics: (params = {}) => unwrap(adminApi.getRevenueAnalytics(params.startDate, params.endDate)),
    getTreatmentAnalytics: (params = {}) => unwrap(adminApi.getTreatmentsAnalytics(params.startDate, params.endDate)),
    getDoctorWorkload: (params = {}) => unwrap(adminApi.getDoctorWorkload(params.startDate, params.endDate)),
    getFollowUpStats: (params = {}) =>
        unwrap(adminApi.getFollowUpStats(params.startDate, params.endDate, params.branch, params.doctorId)),

    // ===== Reports (AAM-06) =====
    getPatientReport: (params = {}) => unwrap(adminApi.getPatientReport(params.startDate, params.endDate, params.branch)),
    getRevenueReport: (params = {}) =>
        unwrap(adminApi.getRevenueReport(params.startDate, params.endDate, params.branch, params.status)),
    getTreatmentReport: (params = {}) =>
        unwrap(adminApi.getTreatmentReport(params.startDate, params.endDate, params.branch, params.doctorId, params.woundType)),

    // ===== Export (AAM-08) — triggers a browser download, returns true on success =====
    downloadReportCsv: (type, params = {}) => {
        const filename = `${(type || 'report').toLowerCase()}-report-${new Date().toISOString().slice(0, 10)}.csv`;
        return downloadBlob(adminApi.exportReport(type, params.startDate, params.endDate, params.branch), filename);
    },
};

export default apiClient;