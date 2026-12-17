import axios from 'axios';

const axiosInstance = axios.create({
    baseURL: 'http://localhost:8080/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Staff and the Patient Portal share this same axios instance
            // and the same localStorage 'token'/'role' keys, so an expired
            // or invalid token has to bounce back to whichever login page
            // actually issued it — a patient hitting a 401 should land on
            // the Patient Portal login, not the staff one.
            const isPatientSession = localStorage.getItem('role') === 'PATIENT';
            localStorage.removeItem('token');
            localStorage.removeItem('role');
            localStorage.removeItem('username');
            if (isPatientSession) {
                localStorage.removeItem('patientId');
                window.location.href = '/patient';
            } else {
                localStorage.removeItem('staffId');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;