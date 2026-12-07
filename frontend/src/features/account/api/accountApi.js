const BASE_URL = "/api/auth";

async function request(endpoint, { method = "POST", data, token } = {}) {
  let response;

  try {
    const headers = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers,
      ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
    });
  } catch {
    throw new Error("Không thể kết nối tới server.");
  }

  const text = await response.text();

  let result = {};
  if (text) {
    try {
      result = JSON.parse(text);
    } catch {
      result = { message: text };
    }
  }

  if (!response.ok) {
    let message = result.message || result.detail || result.error;

    if (!message) {
      if (response.status === 401) {
        message = "Tên đăng nhập hoặc mật khẩu không đúng.";
      } else if (response.status === 403) {
        message = "Tài khoản không có quyền truy cập hoặc không đúng vai trò.";
      } else if (response.status === 409) {
        message = "Tên đăng nhập hoặc email đã tồn tại.";
      } else if (response.status === 400) {
        message = "Thông tin nhập vào không hợp lệ.";
      } else {
        message = `Yêu cầu thất bại (HTTP ${response.status})`;
      }
    }

    throw new Error(message);
  }

  return result;
}

export const accountApi = {
  login: (username, password, role) =>
    request("/login", { data: { username, password, role } }),

  register: (data) =>
    request("/register", { data }),

  me: (token) =>
    request("/me", { method: "GET", token }),
};
