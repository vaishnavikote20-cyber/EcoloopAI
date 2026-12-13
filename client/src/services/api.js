/**
 * api.js — Centralized Axios API Service
 *
 * All HTTP calls to the backend go through this file.
 * This keeps network code out of React components and
 * makes it easy to swap the base URL for deployment.
 *
 * HOW IT WORKS:
 *  - We create one Axios "instance" with the base URL set to the backend.
 *  - A request interceptor automatically attaches the Firebase ID Token
 *    to every request that needs authentication.
 *  - In Phase 5, getAuthToken() will call Firebase to get a real token.
 *    For now it returns 'dev-token' which the backend accepts for testing.
 */

import axios from 'axios';

// Base URL comes from the .env file — change VITE_API_BASE_URL for production
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// ── Create Axios instance ─────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,                             // Give up after 15 seconds
  headers: { 'Content-Type': 'application/json' },
});

// ── Token helper (Phase 5 will replace this) ─────────────────────────────────
/**
 * Returns the current user's Firebase ID Token.
 * Phase 5: replace with  firebase.auth().currentUser?.getIdToken()
 */
export const getAuthToken = async () => {
  const token = localStorage.getItem('campus_reuse_token');
  return token || 'dev-token';
};

// ── Request interceptor — attach token to protected requests ─────────────────
api.interceptors.request.use(
  async (config) => {
    // Only attach the token if the request is marked as requiring auth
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

// ── Response interceptor — normalize errors ───────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred.';

    // Log all API errors to the browser console during development
    console.error(`API Error [${error.response?.status}]:`, message);

    return Promise.reject({ message, status: error.response?.status });
  }
);

// ══════════════════════════════════════════════════════════════
//  ITEMS API
// ══════════════════════════════════════════════════════════════

export const itemsAPI = {
  /**
   * Get all available items with optional filters & pagination.
   * @param {Object} params - { search, category, condition, listingType, minPrice, maxPrice, page, limit, sort }
   */
  getAll: (params = {}) =>
    api.get('/api/items', { params }),

  /**
   * Get a single item by its MongoDB ID.
   */
  getById: (id) =>
    api.get(`/api/items/${id}`),

  /**
   * Get all listings created by the logged-in user.
   */
  getMyListings: () =>
    api.get('/api/items/my/listings', { _requiresAuth: true }),

  /**
   * Create a new item listing. Requires authentication.
   * @param {Object} data - Item form fields
   */
  create: (data) =>
    api.post('/api/items', data, { _requiresAuth: true }),

  /**
   * Update an existing listing. Only the seller can do this.
   * @param {string} id  - Item MongoDB _id
   * @param {Object} data - Fields to update
   */
  update: (id, data) =>
    api.put(`/api/items/${id}`, data, { _requiresAuth: true }),

  /**
   * Delete a listing. Only the seller can do this.
   */
  delete: (id) =>
    api.delete(`/api/items/${id}`, { _requiresAuth: true }),
};

// ══════════════════════════════════════════════════════════════
//  USERS API
// ══════════════════════════════════════════════════════════════

export const usersAPI = {
  /**
   * Register a new user profile in MongoDB after Firebase sign-up.
   * Must be called immediately after createUserWithEmailAndPassword().
   */
  register: (data) =>
    api.post('/api/users/register', data, { _requiresAuth: true }),

  /**
   * Get the logged-in user's MongoDB profile.
   */
  getMe: () =>
    api.get('/api/users/me', { _requiresAuth: true }),

  /**
   * Update the logged-in user's profile (name, photoURL).
   */
  updateMe: (data) =>
    api.put('/api/users/me', data, { _requiresAuth: true }),

  /**
   * Admin: get all users. Returns 403 if not admin.
   */
  getAll: () =>
    api.get('/api/users', { _requiresAuth: true }),
};

// ══════════════════════════════════════════════════════════════
//  REPORTS API
// ══════════════════════════════════════════════════════════════

export const reportsAPI = {
  /**
   * Submit a report against a listing.
   * @param {Object} data - { itemId, reason, details }
   */
  submit: (data) =>
    api.post('/api/reports', data, { _requiresAuth: true }),

  /**
   * Admin: get all reports.
   */
  getAll: (status) =>
    api.get('/api/reports', { params: { status }, _requiresAuth: true }),

  /**
   * Admin: resolve or dismiss a report.
   */
  resolve: (id, data) =>
    api.put(`/api/reports/${id}`, data, { _requiresAuth: true }),
};

export default api;
