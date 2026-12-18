import axios from 'axios';

// Subscribers notified when a protected API call fails with 401 (expired/revoked cookie)
let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

/**
 * Ensures the API base URL ends with /api (without trailing slashes) even if
 * VITE_API_URL was configured as just the backend origin (e.g., https://app.onrender.com).
 */
export function normalizeApiBaseUrl(rawUrl) {
  const cleaned = (rawUrl || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

// Shared Axios client; withCredentials ensures httpOnly JWT cookies are sent on every request.
// 60s timeout accommodates free-tier backend cold starts (e.g., Render sleep wake-up).
const api = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_URL),
  withCredentials: true,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Normalizes Axios/server errors into { message, status, fieldErrors }.
 */
export function extractApiError(error) {
  if (!error) {
    return { message: 'Something went wrong. Please try again.', status: null, fieldErrors: {} };
  }

  // Request reached server and returned structured JSON error from errorHandler.js
  if (error.response) {
    const { status, data } = error.response;
    const fieldErrors = {};

    if (Array.isArray(data?.errors)) {
      for (const item of data.errors) {
        if (item?.field && item?.message && !fieldErrors[item.field]) {
          fieldErrors[item.field] = item.message;
        }
      }
    }

    return {
      message: data?.message || `Request failed with status ${status}`,
      status,
      fieldErrors,
    };
  }

  // Request sent but no response received (server down, offline, or CORS failure)
  if (error.request) {
    return {
      message: 'Unable to reach the server. Please check that the API is running.',
      status: null,
      fieldErrors: {},
    };
  }

  return {
    message: error.message || 'Unexpected request error',
    status: null,
    fieldErrors: {},
  };
}

/**
 * Shared form helper that extracts normalized server/network errors and merges
 * any field-level validation messages into component state.
 */
export function applyFormApiError(error, setFieldErrors, setServerError) {
  const normalized = error?.normalized || extractApiError(error);
  if (setFieldErrors && Object.keys(normalized.fieldErrors).length > 0) {
    setFieldErrors((prev) => ({ ...prev, ...normalized.fieldErrors }));
  }
  if (setServerError) {
    setServerError(normalized.message);
  }
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = extractApiError(error);
    error.normalized = normalized;

    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/session') ||
      requestUrl.includes('/auth/me');

    // Clear active session if a non-auth endpoint rejects due to missing/expired cookie
    if (normalized.status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default api;
