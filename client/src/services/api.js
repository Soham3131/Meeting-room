import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'meeting_rooms_token';
export const USER_STORAGE_KEY = 'meeting_rooms_user';

const apiBaseUrl =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let onUnauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isLoginRequest = requestUrl.includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      if (typeof onUnauthorizedHandler === 'function') {
        onUnauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return (
    error?.response?.data?.error?.message ||
    error?.message ||
    fallback
  );
}

export default api;
