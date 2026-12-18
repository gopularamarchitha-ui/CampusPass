import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('campuspass_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data) {
    const { message, errors } = err.response.data;
    if (Array.isArray(errors) && errors.length > 0) {
      return `${message} (${errors.map((e) => e.message).join(' ')})`;
    }
    if (message) return message;
  }
  return err?.message || fallback;
}

export default api;
