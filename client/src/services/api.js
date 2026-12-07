import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};

export const dashboardApi = {
  get: () => api.get('/dashboard').then((res) => res.data.data),
};

export const plotApi = {
  getAll: (params = {}) => api.get('/plots', { params }).then((res) => res.data.data),
  getById: (id) => api.get(`/plots/${id}`).then((res) => res.data.data),
  create: (payload) => api.post('/plots', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/plots/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/plots/${id}`).then((res) => res.data),
};

export const taskApi = {
  getAll: (params = {}) => api.get('/tasks', { params }).then((res) => res.data.data),
  getById: (id) => api.get(`/tasks/${id}`).then((res) => res.data.data),
  create: (payload) => api.post('/tasks', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/tasks/${id}`, payload).then((res) => res.data),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }).then((res) => res.data),
  remove: (id) => api.delete(`/tasks/${id}`).then((res) => res.data),
};

export const plantApi = {
  getAll: (params = {}) => api.get('/plants', { params }).then((res) => res.data.data),
  getById: (id) => api.get(`/plants/${id}`).then((res) => res.data.data),
  create: (payload) => api.post('/plants', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/plants/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/plants/${id}`).then((res) => res.data),
};

export const volunteerApi = {
  getAll: (params = {}) => api.get('/volunteers', { params }).then((res) => res.data.data),
  getById: (id) => api.get(`/volunteers/${id}`).then((res) => res.data.data),
  create: (payload) => api.post('/volunteers', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/volunteers/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/volunteers/${id}`).then((res) => res.data),
};

export default api;
