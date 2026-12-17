import axiosInstance from '../../../common/api/axiosInstance';

// ===================== Auth (AAM-01) =====================
export const login = (data) => {
    return axiosInstance.post('/auth/login', data);
};

export const logout = () => {
    return axiosInstance.post('/auth/logout');
};

export const setupInitialAdmin = (data) => {
    return axiosInstance.post('/auth/initial-admin', data);
};

export const getCurrentUser = () => {
    return axiosInstance.get('/auth/me');
};

// ===================== Staff Management (AAM-02, AAM-05) =====================
export const getAllStaff = (role, active) => {
    const params = {};
    if (role !== undefined && role !== null) params.role = role;
    if (active !== undefined && active !== null) params.active = active;
    return axiosInstance.get('/staff', { params });
};

export const getStaffById = (id) => {
    return axiosInstance.get(`/staff/${id}`);
};

export const createStaff = (data) => {
    return axiosInstance.post('/staff', data);
};

export const updateStaff = (id, data) => {
    return axiosInstance.put(`/staff/${id}`, data);
};

export const deactivateStaff = (id) => {
    return axiosInstance.patch(`/staff/${id}/deactivate`);
};

export const activateStaff = (id) => {
    return axiosInstance.patch(`/staff/${id}/activate`);
};

export const deleteStaff = (id) => {
    return axiosInstance.delete(`/staff/${id}`);
};

// ===================== Billing / Invoices / Payments / Refunds (AAM-03, AAM-04) =====================
export const createInvoice = (data) => {
    return axiosInstance.post('/billing/invoices', data);
};

export const getPatientsForBilling = () => {
    return axiosInstance.get('/billing/patients');
};

export const getDoctorsForBilling = () => {
    return axiosInstance.get('/billing/doctors');
};

export const getTreatmentsForBilling = (patientId) => {
    const params = {};
    if (patientId) params.patientId = patientId;
    return axiosInstance.get('/billing/treatments', { params });
};

// Logs a billable treatment record (type, duration, cost, outcome) so it
// shows up in getTreatmentsForBilling() above and in the Analytics
// Dashboard's treatment/doctor-workload figures. Nothing in the system
// previously created these records at all. Lives at its own endpoint
// (not under /billing) because only a DOCTOR is allowed to call it — see
// clinical.controller.TreatmentRecordController on the backend.
export const createTreatmentRecord = (data) => {
    return axiosInstance.post('/treatment-records', data);
};

export const getFollowUpsForBilling = (patientId) => {
    const params = {};
    if (patientId) params.patientId = patientId;
    return axiosInstance.get('/billing/follow-ups', { params });
};

export const getAllInvoices = (status) => {
    const params = {};
    if (status) params.status = status;
    return axiosInstance.get('/billing/invoices', { params });
};

export const getInvoiceById = (id) => {
    return axiosInstance.get(`/billing/invoices/${id}`);
};

export const recordPayment = (invoiceId, data) => {
    return axiosInstance.post(`/billing/invoices/${invoiceId}/payments`, data);
};

export const editPayment = (paymentId, data) => {
    return axiosInstance.put(`/billing/payments/${paymentId}`, data);
};

export const getPaymentsByInvoice = (invoiceId) => {
    return axiosInstance.get(`/billing/invoices/${invoiceId}/payments`);
};

export const getRefundsByInvoice = (invoiceId) => {
    return axiosInstance.get(`/billing/invoices/${invoiceId}/refunds`);
};

export const getAllRefunds = () => {
    return axiosInstance.get('/billing/refunds');
};

export const processDirectRefund = (invoiceId, data) => {
    return axiosInstance.post(`/billing/invoices/${invoiceId}/refunds`, data);
};

export const getAuditLogsByInvoice = (invoiceId) => {
    return axiosInstance.get(`/billing/invoices/${invoiceId}/audit`);
};

export const getAllAuditLogs = () => {
    return axiosInstance.get('/billing/audit');
};

// ===================== Approvals (AAM-04) =====================
export const submitApprovalRequest = (data) => {
    return axiosInstance.post('/billing/approvals/request', data);
};

export const getApprovalRequests = (status, search) => {
    const params = {};
    if (status) params.status = status;
    if (search) params.search = search;
    return axiosInstance.get('/billing/approvals', { params });
};

export const getApprovalById = (id) => {
    return axiosInstance.get(`/billing/approvals/${id}`);
};

export const processApprovalDecision = (id, data) => {
    return axiosInstance.put(`/billing/approvals/${id}/decide`, data);
};

// ===================== Analytics & Reports (AAM-06, AAM-07, AAM-09) =====================
export const getDashboardSummary = (startDate, endDate) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return axiosInstance.get('/analytics/dashboard', { params });
};

export const getPatientsAnalytics = (startDate, endDate) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return axiosInstance.get('/analytics/patients', { params });
};

export const getRevenueAnalytics = (startDate, endDate) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return axiosInstance.get('/analytics/revenue', { params });
};

export const getTreatmentsAnalytics = (startDate, endDate) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return axiosInstance.get('/analytics/treatments', { params });
};

export const getDoctorWorkload = (startDate, endDate) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return axiosInstance.get('/analytics/doctor-workload', { params });
};

// AAM-09: Follow-up statistics
export const getFollowUpStats = (startDate, endDate, branch, doctorId) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (branch) params.branch = branch;
    if (doctorId) params.doctorId = doctorId;
    return axiosInstance.get('/analytics/follow-ups', { params });
};

// AAM-06: Reports (patient / revenue / treatment)
export const getPatientReport = (startDate, endDate, branch) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (branch) params.branch = branch;
    return axiosInstance.get('/analytics/reports/patient', { params });
};

export const getRevenueReport = (startDate, endDate, branch, status) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (branch) params.branch = branch;
    // The backend binds `status` straight to the Invoice.InvoiceStatus enum
    // (PENDING_APPROVAL, ISSUED, PARTIALLY_PAID, PAID, ...), which has no
    // "ALL" member. The page's "All Statuses" option is a frontend-only
    // sentinel meaning "don't filter", so it must be left off the request
    // entirely rather than sent as the literal string "ALL" — sending it
    // trips Spring's enum conversion and 400s with "Report Generation Failed".
    if (status && status !== 'ALL') params.status = status;
    return axiosInstance.get('/analytics/reports/revenue', { params });
};

export const getTreatmentReport = (startDate, endDate, branch, doctorId, woundType) => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (branch) params.branch = branch;
    if (doctorId) params.doctorId = doctorId;
    if (woundType) params.woundType = woundType;
    return axiosInstance.get('/analytics/reports/treatment', { params });
};

// AAM-08: Export report as CSV (returns a Blob for direct download)
export const exportReport = (type = 'PATIENT', startDate, endDate, branch) => {
    const params = { type };
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (branch) params.branch = branch;
    return axiosInstance.get('/analytics/export', { params, responseType: 'blob' });
};