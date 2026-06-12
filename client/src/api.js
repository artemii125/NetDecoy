const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function authHeaders() {
  const token = localStorage.getItem("netdecoy_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (_error) {
    return { message: text };
  }
}

export async function request(path, options = {}) {
  const headers = {
    Accept: "application/json",
    ...authHeaders(),
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  const payload = await parseResponse(response);

  if (response.status === 401 && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (!response.ok) {
    const error = new Error(payload?.message || "Ошибка запроса");
    error.status = response.status;
    error.details = payload?.details;
    throw error;
  }

  return payload;
}

export function toQuery(params) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, value);
    }
  });

  const value = search.toString();
  return value ? `?${value}` : "";
}

export const api = {
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: () => request("/auth/me"),
  dashboard: () => request("/dashboard"),
  listenerStatus: () => request("/listener/status"),
  reloadListener: () => request("/listener/reload", { method: "POST" }),
  audit: (params = {}) => request(`/audit${toQuery(params)}`),
  users: (params = {}) => request(`/users${toQuery(params)}`),
  updateUser: (id, payload) =>
    request(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  services: (params = {}) => request(`/services${toQuery(params)}`),
  service: (id) => request(`/services/${id}`),
  createService: (payload) =>
    request("/services", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateService: (id, payload) =>
    request(`/services/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteService: (id) => request(`/services/${id}`, { method: "DELETE" }),
  attempts: (params = {}) => request(`/attempts${toQuery(params)}`),
  attempt: (id) => request(`/attempts/${id}`),
  deleteAttempt: (id) => request(`/attempts/${id}`, { method: "DELETE" }),
  alerts: (params = {}) => request(`/alerts${toQuery(params)}`),
  alert: (id) => request(`/alerts/${id}`),
  updateAlert: (id, payload) =>
    request(`/alerts/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteAlert: (id) => request(`/alerts/${id}`, { method: "DELETE" }),
  rules: (params = {}) => request(`/rules${toQuery(params)}`),
  createRule: (payload) =>
    request("/rules", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRule: (id, payload) =>
    request(`/rules/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteRule: (id) => request(`/rules/${id}`, { method: "DELETE" }),
};
