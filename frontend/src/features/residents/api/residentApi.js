const BASE_URL = "/api/residents";

async function request(path = "", options = {}) {
    const response = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });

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
    getAll: () => request(),

    getById: (id) => request(`/${id}`),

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