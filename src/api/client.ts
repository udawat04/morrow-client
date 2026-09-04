import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { notifySessionExpired } from "../auth/auth-events";
import { ENV } from "../config/environment";
import { API } from "../constants/api";
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from "../auth/token-storage";

let currentSelectedTenantId: string | null = null;

export function setSelectedPgContext(pgId: string | null): void {
  currentSelectedTenantId = pgId;
}

export function getSelectedPgContext(): string | null {
  return currentSelectedTenantId;
}

const apiClient = axios.create({
  baseURL: ENV.API_URL,
  timeout: 20_000,
  headers: { Accept: "application/json" },
});

const refreshClient = axios.create({
  baseURL: ENV.API_URL,
  timeout: 20_000,
  headers: { Accept: "application/json", "Content-Type": "application/json" },
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) return null;

      const response = await refreshClient.post(API.AUTH.REFRESH, { refreshToken });
      const data = response.data?.data;
      if (!data?.accessToken) return null;

      // Backend intentionally does not rotate refresh tokens.
      await saveTokens(data.accessToken, refreshToken);
      return data.accessToken;
    } catch {
      await clearTokens();
      notifySessionExpired();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const accessToken = await getAccessToken();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;

  if (currentSelectedTenantId) {
    config.headers["x-tenant-id"] = currentSelectedTenantId;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes(API.AUTH.REFRESH)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const newAccessToken = await refreshAccessToken();
    if (!newAccessToken) return Promise.reject(error);

    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
    return apiClient(originalRequest);
  },
);

export { apiClient };
