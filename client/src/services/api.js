import axios from 'axios';
import toast from 'react-hot-toast';

export const TOKEN_KEY = 'auth_token';

export const tokenStorage = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable – session lasts until reload */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 on an authenticated call means the session is gone; login/register 401s are shown on the form.
    const isAuthForm = /\/auth\/(login|register)$/.test(error.config?.url || '');
    if (error.response?.status === 401 && !isAuthForm && onUnauthorized) {
      onUnauthorized();
      toast.error('Your session has expired. Please sign in again.', { id: 'session-expired' });
      error.notified = true;
    } else if (!error.response && !axios.isCancel(error)) {
      // No response at all: offline, server down, DNS failure or timeout. A fixed id dedupes simultaneous failures.
      toast.error(getErrorMessage(error), { id: 'network-error' });
      error.notified = true;
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (!error.response) return 'Network error. Check your connection and try again.';
  return 'Something went wrong. Please try again.';
}

export default api;
