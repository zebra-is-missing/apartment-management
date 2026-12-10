import { clearAuthSession, getAuthToken } from "../../account/utils/authStorage";

const BASE_URL = "/api/residents";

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

export const residentApi = {
    getAll: (options) => request("", options),

    getByApartmentId: (id, options) =>
        request(`?${new URLSearchParams({ apartmentId: id })}`, options),

    listDeclarations: (residentId, options) => request(`/${residentId}/declarations`, options),

    saveDeclaration: (residentId, declarationId, data) =>
        request(`/${residentId}/declarations${declarationId ? `/${declarationId}` : ""}`, {
            method: declarationId ? "PUT" : "POST",
            body: JSON.stringify(data),
        }),

    removeDeclaration: (residentId, declarationId) =>
        request(`/${residentId}/declarations/${declarationId}`, { method: "DELETE" }),

    getById: (id, options) => request(`/${id}`, options),
    listResidenceEvents: (id, options) => request(`/${id}/residence-events`, options),
    recordResidenceEvent: (id, data) => request(`/${id}/residence-events`, {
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
