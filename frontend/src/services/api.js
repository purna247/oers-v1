import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401s and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Avoid infinite redirects if they fail login itself
      if (window.location.pathname !== '/login') {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (data) => api.post('/auth/login', data);

// Admin
export const getPrograms = () => api.get('/admin/programs');
export const createProgram = (data) => api.post('/admin/programs', data);
export const getDashboardSummary = () => api.get('/admin/dashboard-summary');
export const uploadStudents = (formData) => api.post('/admin/upload-students', formData);
export const uploadSubjects = (formData) => api.post('/admin/upload-subjects', formData);
export const uploadAdvisors = (formData) => api.post('/admin/upload-advisors', formData);
export const getEvents = () => api.get('/admin/events');
export const getSubjectsForEvent = (eventId) => api.get('/admin/subjects', { params: { event_id: eventId } });
export const createBulkEvents = (data) => api.post('/admin/events/bulk', data);
export const deleteEvent = (id) => api.delete(`/admin/events/${id}`);
export const getRegistrations = (eventId) => api.get('/admin/registrations', { params: { event_id: eventId } });
export const confirmPayment = (id) => api.post(`/admin/registrations/${id}/confirm-payment`);
export const manualRegister = (data) => api.post('/admin/registrations/manual', data);
export const getAdvisors = () => api.get('/admin/advisors');
export const deactivateAdvisor = (id) => api.delete(`/admin/advisors/${id}`);
export const reactivateAdvisor = (id) => api.put(`/admin/advisors/${id}/reactivate`);
export const getStudents = () => api.get('/admin/students');
export const createStudent = (data) => api.post('/admin/students', data);
export const updateStudent = (id, data) => api.put(`/admin/students/${id}`, data);
export const deleteStudent = (id) => api.delete(`/admin/students/${id}`);
export const toggleStudentStatus = (id, status) => api.put(`/admin/students/${id}/status`, { status });
export const downloadReport = (eventId, format) => api.get('/admin/reports', { params: { event_id: eventId, format }, responseType: 'blob' });
export const createAdmin = (data) => api.post('/admin/create-admin', data);
export const getSchedule = (eventId) => api.get('/admin/schedule', { params: { event_id: eventId } });
export const addScheduleEntry = (data) => api.post('/admin/schedule', data);
export const updateScheduleEntry = (id, data) => api.put(`/admin/schedule/${id}`, data);
export const deleteScheduleEntry = (id) => api.delete(`/admin/schedule/${id}`);
export const cloneSchedule = (data) => api.post('/admin/schedule/clone', data);

// Advisor
export const getAdvisorEvents = () => api.get('/advisor/events');
export const getAdvisorStudents = (eventId) => api.get('/advisor/students', { params: eventId ? { event_id: eventId } : {} });
export const previewAttendanceUpload = (formData) => api.post('/advisor/upload-attendance/preview', formData);
export const confirmAttendanceUpload = (formData) => api.post('/advisor/upload-attendance/confirm', formData);

// Student
export const getStudentProfile = () => api.get('/student/profile');
export const getStudentEvents = () => api.get('/student/events');
export const registerForEvent = (data) => api.post('/student/register', data);
export const getStudentRegistrations = () => api.get('/student/registrations');
export const downloadAdmitCard = (eventId) => api.get('/student/admit-card', { params: { event_id: eventId }, responseType: 'blob' });
export const getStudentSchedule = (eventId) => api.get('/student/schedule', { params: { event_id: eventId } });
export const createOrder = (registrationId) => api.post('/payment/create-order', { registration_id: registrationId });
export const verifyPayment = (data) => api.post('/payment/verify', data);
export const getPaymentStatus = (registrationId) => api.get(`/payment/status/${registrationId}`);

export default api;
