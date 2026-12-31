/**
 * api.js — Centralized Axios API Service for Ecoloop AI
 */

import axios from 'axios';
import { auth } from '../firebase';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const isProdBrowser =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname);

const BASE_URL = rawBaseUrl || (isProdBrowser ? '' : 'http://localhost:5000');

if (isProdBrowser && !rawBaseUrl) {
  console.error(
    'Ecoloop AI config error: VITE_API_BASE_URL is not set in this production deployment. ' +
      'Set VITE_API_BASE_URL in your Vercel environment variables to your deployed backend URL.'
  );
} else if (isProdBrowser && /^http:\/\/(localhost|127\.0\.0\.1)/i.test(rawBaseUrl)) {
  console.error(
    `Ecoloop AI config error: VITE_API_BASE_URL is pointing to "${rawBaseUrl}" in production. ` +
      'Update it to your deployed HTTPS backend URL.'
  );
}

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 25000,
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
    let message = error.response?.data?.message;

    if (!message) {
      if (error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '')) {
        message = 'The server took too long to respond. Please try again in a moment.';
      } else if (!error.response) {
        if (isProdBrowser && (!rawBaseUrl || /^http:\/\/(localhost|127\.0\.0\.1)/i.test(rawBaseUrl))) {
          message =
            'Backend API URL is not configured for this deployment. Please check VITE_API_BASE_URL in Vercel.';
        } else {
          message =
            'Unable to reach the Ecoloop AI server. Please check your internet connection or try again shortly.';
        }
      } else {
        message = error.message || 'An unexpected error occurred.';
      }
    }

    console.error(`API Error [${error.response?.status || 'NET'}]:`, message);
    return Promise.reject({
      message,
      status: error.response?.status,
      isNetworkError: !error.response,
    });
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
