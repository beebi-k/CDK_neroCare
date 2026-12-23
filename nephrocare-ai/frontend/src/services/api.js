import axios from "axios";
import { API_BASE_URL } from "../utils/constants";

let accessToken = null;
let onAuthFailure = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token;
};
export const getAccessToken = () => accessToken;
export const setAuthFailureHandler = (fn) => {
  onAuthFailure = fn;
};

// Main instance used by every service. withCredentials sends the HttpOnly refresh cookie.
const api = axios.create({ baseURL: API_BASE_URL, withCredentials: true });

// Interceptor-free instance used only for the refresh call (avoids loops).
const bare = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

/** Single in-flight refresh. Refresh tokens rotate, so concurrent refreshes would trip reuse detection. */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = bare
      .post("/auth/refresh")
      .then((res) => {
        accessToken = res.data.access_token;
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export const csrfHeaders = { "X-Requested-With": "XMLHttpRequest" };

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.startsWith("/auth/") && original.url !== "/auth/me";
    if (status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        const data = await refreshSession();
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch {
        accessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (error.response) {
    const detail = error.response.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((d) => d.msg).join("; ");
    if (error.response.status >= 500) return "Server error. Please try again later.";
    return fallback;
  }
  if (error.request) return "Cannot reach the server. Please check that the backend is running.";
  return error.message || fallback;
}

export default api;
