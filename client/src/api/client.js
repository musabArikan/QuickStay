import axios from "axios";

const rawBaseUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:3000").trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");
export const CURRENCY = (import.meta.env.VITE_CURRENCY || "$").trim() || "$";

export const DEMO_TOKEN_KEY = "stayai_demo_token";
export const DEMO_SESSION_KEY = "stayai_demo_session_id";
export const MANUAL_LOGOUT_KEY = "stayai_manual_logout";

let clerkTokenProvider = null;
let serverWakingListener = null;
let demoUnauthorizedListener = null;

export const registerClerkTokenProvider = (fn) => {
  clerkTokenProvider = typeof fn === "function" ? fn : null;
};

export const registerServerWakingListener = (fn) => {
  serverWakingListener = typeof fn === "function" ? fn : null;
};

export const registerDemoUnauthorizedListener = (fn) => {
  demoUnauthorizedListener = typeof fn === "function" ? fn : null;
};

export const getStoredDemoToken = () => {
  try {
    return localStorage.getItem(DEMO_TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

export const setStoredDemoAuth = (token, demoSessionId) => {
  try {
    if (token) localStorage.setItem(DEMO_TOKEN_KEY, token);
    if (demoSessionId) localStorage.setItem(DEMO_SESSION_KEY, demoSessionId);
  } catch {
    // Ignore storage quota errors
  }
};

export const clearStoredDemoToken = () => {
  try {
    localStorage.removeItem(DEMO_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
};

export const getStoredDemoSessionId = () => {
  try {
    return localStorage.getItem(DEMO_SESSION_KEY) || "";
  } catch {
    return "";
  }
};

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

let slowRequestCount = 0;
const requestTimers = new WeakMap();

const clearSlowTimer = (config) => {
  if (!config) return;
  const entry = requestTimers.get(config);
  if (!entry) return;
  clearTimeout(entry.timer);
  requestTimers.delete(config);
  if (entry.markedSlow) {
    slowRequestCount = Math.max(0, slowRequestCount - 1);
    if (slowRequestCount === 0 && serverWakingListener) {
      serverWakingListener(false);
    }
  }
};

apiClient.interceptors.request.use(async (config) => {
  const entry = { markedSlow: false, timer: null };
  entry.timer = setTimeout(() => {
    entry.markedSlow = true;
    slowRequestCount += 1;
    if (serverWakingListener) serverWakingListener(true);
  }, 3000);
  requestTimers.set(config, entry);

  // Skip automatic token injection if caller already supplied Authorization
  if (!config.headers?.Authorization) {
    let token = "";
    if (clerkTokenProvider) {
      try {
        token = (await clerkTokenProvider()) || "";
      } catch {
        token = "";
      }
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      const demoToken = getStoredDemoToken();
      if (demoToken) {
        config.headers.Authorization = `Bearer ${demoToken}`;
      }
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    clearSlowTimer(response.config);
    return response;
  },
  (error) => {
    clearSlowTimer(error?.config);

    if (error?.response?.status === 401) {
      const hadDemoToken = Boolean(getStoredDemoToken());
      if (hadDemoToken) {
        clearStoredDemoToken();
        if (demoUnauthorizedListener) {
          demoUnauthorizedListener();
        }
      }
    }

    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = "Something went wrong") => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

export default apiClient;
