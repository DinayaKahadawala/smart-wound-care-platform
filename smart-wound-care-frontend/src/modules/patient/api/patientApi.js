import axiosInstance from '../../../common/api/axiosInstance';

export const registerPatient = (data) => {
    return axiosInstance.post('/patients', data);
};

export const searchPatients = (keyword) => {
    return axiosInstance.get(`/patients/search?keyword=${keyword}`);
};

export const getPatientById = (patientId) => {
    return axiosInstance.get(`/patients/${patientId}`);
};

export const updatePatient = (patientId, data) => {
    return axiosInstance.put(`/patients/${patientId}`, data);
};

export const getAllActivePatients = () => {
    return axiosInstance.get('/patients');
};
export const checkDuplicate = (value) => {
    return axiosInstance.get(`/patients/check-duplicate?value=${value}`);
};
// Medical History
export const addMedicalHistory = (patientId, data) => {
    return axiosInstance.post(`/patients/${patientId}/medical-history`, data);
};

export const getMedicalHistory = (patientId) => {
    return axiosInstance.get(`/patients/${patientId}/medical-history`);
};

// Consent
export const createConsent = (patientId, data) => {
    return axiosInstance.post(`/patients/${patientId}/consents`, data);
};

export const getConsents = (patientId) => {
    return axiosInstance.get(`/patients/${patientId}/consents`);
};

export const withdrawConsent = (patientId, consentId) => {
    return axiosInstance.patch(`/patients/${patientId}/consents/${consentId}/withdraw`);
};

// Follow-ups
// Follow-ups
export const createFollowUp = (patientId, data) => {
    return axiosInstance.post(`/patients/${patientId}/follow-ups`, data);
};

export const getFollowUps = (patientId) => {
    return axiosInstance.get(`/patients/${patientId}/follow-ups`);
};

export const getAllFollowUps = () => {
    return axiosInstance.get('/follow-ups/all');
};

export const getFollowUpById = (id) => {
    return axiosInstance.get(`/follow-ups/${id}`);
};

export const scheduleFollowUpAppointment = (id, data) => {
    return axiosInstance.patch(`/follow-ups/${id}/schedule`, data);
};

export const markFollowUpCompleted = (id) => {
    return axiosInstance.patch(`/follow-ups/${id}/complete`);
};

export const markFollowUpMissed = (id, reason) => {
    // The backend accepts an optional { reason } body (FollowUpMissedRequest)
    // for care-continuity gap analysis. This was previously never sent, so
    // the reason the caller typed was silently discarded and every missed
    // follow-up recorded no reason at all.
    return axiosInstance.patch(`/follow-ups/${id}/missed`, reason ? { reason } : {});
};

export const createConsultation = (patientId, data) => {
    return axiosInstance.post(`/patients/${patientId}/consultations`, data);
};

export const getConsultations = (patientId) => {
    return axiosInstance.get(`/patients/${patientId}/consultations`);
};

export const getMedicalHistorySummary = () => {
    return axiosInstance.get('/medical-history/summary');
};

export const getAllConsentsList = () => {
    return axiosInstance.get('/consents/all');
};

export const deleteFollowUp = (patientId, followUpId) => {
    return axiosInstance.delete(`/patients/${patientId}/follow-ups/${followUpId}`);
};

export const updateConsultation = (patientId, recordId, data) => {
    return axiosInstance.put(`/patients/${patientId}/consultations/${recordId}`, data);
};

export const archiveConsultation = (patientId, recordId) => {
    return axiosInstance.patch(`/patients/${patientId}/consultations/${recordId}/archive`);
};

export const deleteMedicalHistoryRecord = (patientId, recordId) => {
    return axiosInstance.delete(`/patients/${patientId}/medical-history/${recordId}`);
};

export const getArchivedPatients = () => {
    return axiosInstance.get('/patients/archived');
};

export const archivePatient = (patientId) => {
    return axiosInstance.patch(`/patients/${patientId}/archive`);
};

export const reactivatePatient = (patientId) => {
    return axiosInstance.patch(`/patients/${patientId}/reactivate`);
};

export const activatePatientAccount = (data) => {
    return axiosInstance.post('/patient-accounts/activate', data);
};

export const patientLogin = (data) => {
    return axiosInstance.post('/patient-accounts/login', data);
};

export const changePatientPassword = (data) => {
    return axiosInstance.post('/patient-accounts/change-password', data);
};

export const updateConsentType = (consentId, consentType) => {
    return axiosInstance.patch(`/consents/${consentId}/type`, { consentType });
};

export const adminWithdrawConsent = (consentId) => {
    return axiosInstance.patch(`/consents/${consentId}/withdraw`);
};

export const patientWithdrawConsent = (patientId, consentId) => {
    return axiosInstance.patch(`/patients/${patientId}/consents/${consentId}/patient-withdraw`);
};

// Wound cases & healing progress (read-only, for the Patient Portal's
// "Healing Progress" tab)
export const getWoundCasesForPatient = (patientId) => {
    return axiosInstance.get(`/wound-cases/patient/${patientId}`);
};

export const getWoundAssessments = (woundCaseId) => {
    return axiosInstance.get(`/assessments/wound/${woundCaseId}`);
};

// Appointments & queue token (read-only, for the Patient Portal's
// "Appointments" tab)
export const getPatientAppointments = (patientId) => {
    return axiosInstance.get(`/appointments/patient/${patientId}`);
};

export const getPatientQueueEntries = (patientId) => {
    return axiosInstance.get(`/queue/patient/${patientId}`);
};