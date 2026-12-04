import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const normalizedApiUrl = configuredApiUrl.replace(/\/+$/, '');
const API_BASE_URL = normalizedApiUrl.endsWith('/api')
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
const STORAGE_BLOCKED_TOAST_ID = 'storage-blocked-notification';

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    // Handle storage blocked error - show toast only once using toastId deduplication
    if (error.response?.data?.code === 'STORAGE_BLOCKED') {
      // Import toast dynamically to avoid circular dependency
      import('react-hot-toast').then(({ toast }) => {
        // Use a fixed toastId - React Hot Toast will not create duplicate if same ID exists
        toast.error(
          error.response.data.message || 
          'Your account has been blocked from using Cloud Storage. Please contact the administrator for assistance.',
          { id: STORAGE_BLOCKED_TOAST_ID }
        );
      });
    }

    return Promise.reject(error);
  }
);

// Auth API
const getLoginDeviceId = () => {
  const storageKey = 'securecloud-device-id';
  let deviceId = localStorage.getItem(storageKey);

  if (!deviceId) {
    deviceId = globalThis.crypto?.randomUUID?.()
      || `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(storageKey, deviceId);
  }

  return deviceId;
};

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', { ...data, deviceId: getLoginDeviceId() }),
  getMe: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  changePassword: (data) => api.patch('/auth/change-password', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (token, data) => api.post(`/auth/reset-password/${token}`, data),
};

// Files API
export const filesAPI = {
  upload: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    });
  },
  list: (params = {}) => api.get('/files', { params }),
  getInfo: (id) => api.get(`/files/${id}`),
  download: (id) => api.get(`/files/${id}/download`, { responseType: 'blob' }),
  delete: (id) => api.delete(`/files/${id}`),
  getStorageUsage: () => api.get('/files/storage/usage'),
  rename: (id, displayName) => api.patch(`/files/${id}/rename`, { displayName }),
};

// Users API (Profile picture)
export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  uploadProfilePicture: (file, onProgress) => {
    const formData = new FormData();
    formData.append('profilePicture', file);
    return api.post('/users/profile-picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    });
  },
  removeProfilePicture: () => api.delete('/users/profile-picture'),
  getProfilePicture: () => api.get('/users/profile-picture', { responseType: 'blob' }),
  getStorageInfo: () => api.get('/admin/user/storage-info'),
};

// Support API
export const supportAPI = {
  createTicket: (data) => api.post('/support', data),
  getMyTickets: (params = '') => api.get(`/support${params ? `?${params}` : ''}`),
  getTicketDetails: (id) => api.get(`/support/${id}`),
};

// Security notifications
export const notificationsAPI = {
  list: (limit = 20) => api.get('/notifications', { params: { limit } }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
};

// Admin API
export const adminAPI = {
  getDashboardStats: () => api.get('/admin/dashboard', { params: { _t: Date.now() } }),
  getUsers: (params = '') => {
    const separator = params ? '?' : '?'; // params is a query string without leading ?, so always use ?
    return api.get(`/admin/users${separator}${params}${params ? '&' : ''}_t=${Date.now()}`);
  },
  getUserDetails: (id) => api.get(`/admin/users/${id}`, { params: { _t: Date.now() } }),
  updateUserStatus: (id, data) => api.patch(`/admin/users/${id}/status`, data),
  updateUserRole: (id, data) => api.patch(`/admin/users/${id}/role`, data),
  updateUserStorage: (id, data) => api.patch(`/admin/users/${id}/storage`, data),
  getAuditLogs: (params = '') => api.get(`/admin/audit-logs?${params}`, { params: { _t: Date.now() } }),
  getSupportTickets: (params = '') => api.get(`/admin/support${params ? `?${params}` : ''}`),
  getSupportTicketDetails: (id) => api.get(`/admin/support/${id}`),
  replyToSupportTicket: (id, data) => api.patch(`/admin/support/${id}/reply`, data),
  updateSupportTicketStatus: (id, data) => api.patch(`/admin/support/${id}/status`, data),
  handleSupportStorageDecision: (id, data) => api.patch(`/admin/support/${id}/storage`, data),
};

// Super Admin API
export const superAdminAPI = {
  getProfile: () => api.get('/superadmin/profile'),
  getAdmins: (params = '') => api.get(`/superadmin/admins?${params}`),
  createAdmin: (data) => api.post('/superadmin/admins', data),
  getAdminDetails: (id) => api.get(`/superadmin/admins/${id}`),
  updateAdminStatus: (id, data) => api.patch(`/superadmin/admins/${id}/status`, data),
  deleteAdmin: (id) => api.delete(`/superadmin/admins/${id}`),
  resetAdminPassword: (id) => api.post(`/superadmin/admins/${id}/reset-password`),
};

export default api;