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

export async function downloadTicketPdfFile(registrationId, ticketCode) {
  const res = await api.get(`/registrations/${registrationId}/ticket-pdf`, {
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CampusPass-${ticketCode}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export default api;
