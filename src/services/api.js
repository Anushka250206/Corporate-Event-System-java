import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:8080/api' });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  const isAuthEndpoint =
    /^\/auth\/(login|register)(?:\?|$)/.test(config.url || '');

  if (isAuthEndpoint) {
    delete config.headers.Authorization;
  } else if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
};

// Events
export const eventsAPI = {
  getAll: () => API.get('/events'),
  getById: (id) => API.get(`/events/${id}`),
  search: (params) => API.get('/events/search', { params }),
  create: (data) => API.post('/events', data),
  update: (id, data) => API.put(`/events/${id}`, data),
  delete: (id) => API.delete(`/events/${id}`),
};

// Registrations
export const registrationsAPI = {
  register: (eventId) => API.post(`/registrations/events/${eventId}`),
  cancel: (eventId) => API.delete(`/registrations/events/${eventId}`),
  myRegistrations: () => API.get('/registrations/my'),
  eventRegistrations: (eventId) => API.get(`/registrations/events/${eventId}`),
  markAttendance: (eventId, registrationId) =>
    API.patch(`/registrations/events/${eventId}/attendance/${registrationId}`),
};

// Feedback
export const feedbackAPI = {
  submit: (data) => API.post('/feedback', data),
  getEventFeedback: (eventId) => API.get(`/feedback/events/${eventId}`),
};

// Admin
export const adminAPI = {
  getStats: () => API.get('/admin/stats'),
  getUsers: () => API.get('/admin/users'),
  toggleUser: (id) => API.patch(`/admin/users/${id}/toggle`),
  updateRole: (id, role) =>
    API.patch(`/admin/users/${id}/role`, { role }),
};

// Companies
export const companiesAPI = {
  getAll: () => API.get('/companies'),
  getDepartments: (companyId) => API.get(`/companies/${companyId}/departments`),
};

// QR Ticket API
export const ticketsAPI = {
  issue: (registrationId) =>
    API.post(`/tickets/registrations/${registrationId}/issue`),

checkIn: (token, eventId) =>
  API.post('/tickets/check-in', {
    token,
    eventId: String(eventId)
  }),
};
export default API;

export const waitlistAPI = {
  manage: (eventId) =>
    API.get(`/waitlist/events/${eventId}/manage`),
  availability: (eventId) =>
    API.get(`/waitlist/events/${eventId}/availability`),
  join: (eventId) =>
    API.post(`/waitlist/events/${eventId}/join`),

  myPosition: (eventId) =>
    API.get(`/waitlist/events/${eventId}/my-position`),

  leave: (eventId) =>
    API.delete(`/waitlist/events/${eventId}/leave`),

  accept: (eventId) =>
    API.post(`/waitlist/events/${eventId}/accept`),

  decline: (eventId) =>
    API.post(`/waitlist/events/${eventId}/decline`),
};