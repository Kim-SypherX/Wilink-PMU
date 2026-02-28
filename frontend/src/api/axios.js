import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor — handle 401 + token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.startsWith('/auth/')) {
            originalRequest._retry = true;
            const refreshToken = localStorage.getItem('refreshToken');

            if (refreshToken) {
                try {
                    const res = await axios.post(`/api/auth/refresh`, { refreshToken });
                    const { accessToken } = res.data.data;
                    localStorage.setItem('accessToken', accessToken);
                    originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                    return api(originalRequest);
                } catch {
                    localStorage.removeItem('accessToken');
                    localStorage.removeItem('refreshToken');
                    window.location.href = '/login';
                }
            } else {
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

// ─── Auth ───
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
};

// ─── User ───
export const userAPI = {
    getMe: () => api.get('/users/me'),
    updateMe: (data) => api.put('/users/me', data),
};

// ─── Courses ───
export const courseAPI = {
    getAll: () => api.get('/courses'),
    getById: (id) => api.get(`/courses/${id}`),
    create: (data) => api.post('/admin/courses', data),
    publierResultat: (id, data) => api.put(`/admin/courses/${id}/resultat`, data),
};

// ─── Paris ───
export const pariAPI = {
    placer: (data) => api.post('/paris', data),
    getAll: () => api.get('/paris'),
    getById: (id) => api.get(`/paris/${id}`),
};

// ─── Groupes ───
export const groupeAPI = {
    create: (data) => api.post('/groupes', data),
    rejoindre: (id) => api.post(`/groupes/${id}/rejoindre`),
    getAll: () => api.get('/groupes'),
    getById: (id) => api.get(`/groupes/${id}`),
};

// ─── Complétifs ───
export const completifAPI = {
    create: (data) => api.post('/completifs', data),
    contribuer: (id, data) => api.post(`/completifs/${id}/contribuer`, data),
    getAll: () => api.get('/completifs'),
};

// ─── Crédits ───
export const creditAPI = {
    getAll: () => api.get('/credits'),
    accorder: (data) => api.post('/admin/credits', data),
    rembourser: (id, data) => api.post(`/credits/${id}/rembourser`, data),
};

// ─── Chat ───
export const chatAPI = {
    getMessages: (groupeId) => api.get(`/groupes/${groupeId}/messages`),
    uploadFile: (formData) => api.post('/chat/upload', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    }),
};

// ─── PMU Sync (Admin) ───
export const pmuAPI = {
    sync: () => api.post('/admin/pmu/sync'),
    getProgramme: (date) => api.get('/admin/pmu/programme' + (date ? `?date=${date}` : '')),
};

export const transactionAPI = {
    getAll: () => api.get('/transactions'),
};

export default api;
