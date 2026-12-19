import axios from 'axios';

export const API_BASE_URL = 'https://shivanitech.in';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
});

export function setAuthHeader(token: string | null) {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

export function getAuthHeader(): string | undefined {
  const raw = apiClient.defaults.headers.common.Authorization;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
}
