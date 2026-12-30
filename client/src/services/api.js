/**
 * api.js — Centralized Axios API Service for Ecoloop AI
 */

import axios from 'axios';
import { auth } from '../firebase';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Returns the current user's real Firebase ID Token.
 */
export const getAuthToken = async () => {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  return currentUser.getIdToken();
};

api.interceptors.request.use(
  async (config) => {
    if (config._requiresAuth) {
      const token = await getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred.';
    console.error(`API Error [${error.response?.status || 'NET'}]:`, message);
    return Promise.reject({ message, status: error.response?.status });
  }
);

// ══════════════════════════════════════════════════════════════
//  ITEMS API
// ══════════════════════════════════════════════════════════════
export const itemsAPI = {
  getAll: (params = {}) => api.get('/api/items', { params }),
  getById: (id) => api.get(`/api/items/${id}`),
  getMyListings: () => api.get('/api/items/my/listings', { _requiresAuth: true }),
  create: (data) => api.post('/api/items', data, { _requiresAuth: true }),
  update: (id, data) => api.put(`/api/items/${id}`, data, { _requiresAuth: true }),
  delete: (id) => api.delete(`/api/items/${id}`, { _requiresAuth: true }),
};

// ══════════════════════════════════════════════════════════════
//  USERS API
// ══════════════════════════════════════════════════════════════
export const usersAPI = {
  getAdminStatus: () => api.get('/api/users/admin-status'),
  claimAdmin: (data) => api.post('/api/users/claim-admin', data, { _requiresAuth: true }),
  register: (data) => api.post('/api/users/register', data, { _requiresAuth: true }),
  getMe: () => api.get('/api/users/me', { _requiresAuth: true }),
  updateMe: (data) => api.put('/api/users/me', data, { _requiresAuth: true }),
};

// ══════════════════════════════════════════════════════════════
//  ORDERS API
// ══════════════════════════════════════════════════════════════
export const ordersAPI = {
  create: (data) => api.post('/api/orders', data, { _requiresAuth: true }),
  getMyPurchases: () => api.get('/api/orders/my-purchases', { _requiresAuth: true }),
  getSellerRequests: () => api.get('/api/orders/seller-requests', { _requiresAuth: true }),
  updateStatus: (id, status) => api.put(`/api/orders/${id}/status`, { status }, { _requiresAuth: true }),
};

// ══════════════════════════════════════════════════════════════
//  REPORTS API
// ══════════════════════════════════════════════════════════════
export const reportsAPI = {
  submit: (data) => api.post('/api/reports', data, { _requiresAuth: true }),
  getAll: (status) => api.get('/api/reports', { params: { status }, _requiresAuth: true }),
  resolve: (id, data) => api.put(`/api/reports/${id}`, data, { _requiresAuth: true }),
};

// ══════════════════════════════════════════════════════════════
//  ASK ECO CHAT API
// ══════════════════════════════════════════════════════════════
export const chatAPI = {
  send: (message, history = []) => api.post('/api/chat', { message, history }),
};

// ══════════════════════════════════════════════════════════════
//  ADMIN API
// ══════════════════════════════════════════════════════════════
export const adminAPI = {
  getAnalytics: () => api.get('/api/admin/analytics', { _requiresAuth: true }),
  getUsers: () => api.get('/api/admin/users', { _requiresAuth: true }),
  updateUserStatus: (id, status) => api.put(`/api/admin/users/${id}/status`, { status }, { _requiresAuth: true }),
  getItems: () => api.get('/api/admin/items', { _requiresAuth: true }),
  getOrders: () => api.get('/api/admin/orders', { _requiresAuth: true }),
};

export default api;
