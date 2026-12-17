import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8080/api',
});

// Attach the same JWT every other module uses, so clinical endpoints
// are authenticated exactly like the rest of the app.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const WoundCaseService = {
    getAllCases: () => api.get('/wound-cases'),
    getNextWoundId: () => api.get('/wound-cases/next-id'),
    getCasesByPatientId: (patientId) => api.get(`/wound-cases/patient/${patientId}`),
    getCaseById: (id) => api.get(`/wound-cases/${id}`),
    createCase: (data) => api.post('/wound-cases', data),
    updateCase: (id, data) => api.put(`/wound-cases/${id}`, data),
    deleteCase: (id) => api.delete(`/wound-cases/${id}`),
};

export const WoundAssessmentService = {
    getAssessmentsByCaseId: (caseId) => api.get(`/assessments/wound/${caseId}`),
    getAssessmentById: (id) => api.get(`/assessments/${id}`),
    createAssessment: (data) => api.post('/assessments', data),
    validateAssessment: (id, data) => api.put(`/assessments/${id}/validate`, data),
};

export const HealingProgressService = {
    getHealingProgress: (caseId) => api.get(`/healing-progress/wound/${caseId}`),
};

export const WoundImageService = {
    getImagesByWoundCaseId: (woundCaseId) => api.get(`/wound-images/wound/${woundCaseId}`),
    // Content-Type is deliberately left unset on both calls below. A bare
    // 'multipart/form-data' string (no boundary) stops the browser from
    // attaching its own auto-generated boundary, so Spring can't parse the
    // body and every upload fails with a 500 regardless of the file.
    uploadImage: (woundCaseId, description, uploadedBy, file) => {
        const formData = new FormData();
        formData.append('woundCaseId', woundCaseId);
        formData.append('description', description);
        formData.append('uploadedBy', uploadedBy);
        formData.append('file', file);
        return api.post('/wound-images', formData);
    },
    replaceImage: (oldImageId, woundCaseId, description, uploadedBy, file) => {
        const formData = new FormData();
        formData.append('woundCaseId', woundCaseId);
        formData.append('description', description);
        formData.append('uploadedBy', uploadedBy);
        formData.append('file', file);
        return api.put(`/wound-images/${oldImageId}/replace`, formData);
    },
    deactivateImage: (id) => api.delete(`/wound-images/${id}`),
    // Build a displayable <img src> from what the backend returns
    // (WoundImageDto.imageUrl is already "/api/wound-images/file/xxx").
    getFileUrl: (imageUrl) => `http://localhost:8080${imageUrl}`,
};

export const TreatmentNoteService = {
    getNotesByAssessmentId: (assessmentId) => api.get(`/treatments/assessment/${assessmentId}`),
    createNote: (data) => api.post('/treatments', data),
    updateNote: (id, data) => api.put(`/treatments/${id}`, data),
    deleteNote: (id) => api.delete(`/treatments/${id}`),
};

export default api;