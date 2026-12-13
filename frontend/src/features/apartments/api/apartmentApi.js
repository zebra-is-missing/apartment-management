
import { clearAuthSession, getAuthToken } from "../../account/utils/authStorage";

const BASE_URL = "/api/apartments";

async function request(path = "", options = {}) {
  const token = getAuthToken();
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    clearAuthSession();
  }

  if (!response.ok) {
    const body = await response.text();
    let message = body;

    try {
      const data = JSON.parse(body);
      message = data.message || data.error || body;
    } catch {
      // Giữ nguyên thông báo trả về dạng text.
    }

    throw new Error(message || `HTTP ${response.status}`);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const apartmentApi = {
  getAll: (options) => request("", options),

  getById: (id, options) => request(`/${id}`, options),

  getVehicles: (id, options) => request(`/${id}/vehicles`, options),

  registerVehicle: (id, data) =>
    request(`/${id}/vehicles`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  create: (data) =>
    request("", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    request(`/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  remove: (id) =>
    request(`/${id}`, {
      method: "DELETE",
    }),
};
