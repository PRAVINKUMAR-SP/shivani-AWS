import axios from 'axios';

export const API_BASE_URL = 'https://shivanitech.in';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 18000,
});

apiClient.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (method === 'get') {
    config.headers = config.headers || {};
    config.headers['Cache-Control'] = 'no-cache';
    config.headers.Pragma = 'no-cache';
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as
      | (typeof error.config & { _retried?: boolean })
      | undefined;
    const method = (config?.method || '').toLowerCase();
    const status: number | undefined = error?.response?.status;
    const isTransient = !status || status === 502 || status === 503 || status === 504;

    if (config && method === 'get' && !config._retried && isTransient) {
      config._retried = true;
      await new Promise<void>((resolve) => setTimeout(() => resolve(), 600));
      return apiClient.request(config);
    }
    return Promise.reject(error);
  }
);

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
