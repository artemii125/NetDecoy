const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function authHeaders() {
  const token = localStorage.getItem("security_token");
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
  audit: (params = {}) => request(`/audit${toQuery(params)}`),
  events: (params = {}) => request(`/events${toQuery(params)}`),
  event: (id) => request(`/events/${id}`),
  createEvent: (payload) =>
    request("/events", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateEvent: (id, payload) =>
    request(`/events/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteEvent: (id) => request(`/events/${id}`, { method: "DELETE" }),
  zones: (params = {}) => request(`/zones${toQuery(params)}`),
  createZone: (payload) =>
    request("/zones", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateZone: (id, payload) =>
    request(`/zones/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteZone: (id) => request(`/zones/${id}`, { method: "DELETE" }),
  incidents: (params = {}) => request(`/incidents${toQuery(params)}`),
  incident: (id) => request(`/incidents/${id}`),
  createIncident: (payload) =>
    request("/incidents", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateIncident: (id, payload) =>
    request(`/incidents/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: "DELETE" }),
  personnel: (params = {}) => request(`/personnel${toQuery(params)}`),
  createPerson: (payload) =>
    request("/personnel", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updatePerson: (id, payload) =>
    request(`/personnel/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deletePerson: (id) => request(`/personnel/${id}`, { method: "DELETE" }),
};
