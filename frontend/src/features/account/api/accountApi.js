
const BASE_URL = "/api/auth";

async function request(endpoint, data) {
  let response;

  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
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
    let message =
      result.message ||
      result.detail ||
      result.error ||
      `Yêu cầu thất bại (HTTP ${response.status})`;

    // Spring Boot có thể ẩn reason của ResponseStatusException.
    if (response.status === 401) {
      message = "Tên đăng nhập hoặc mật khẩu không đúng.";
    } else if (response.status === 403) {
      message = "Tài khoản không có quyền truy cập hoặc đã bị khóa.";
    } else if (response.status === 409) {
      message = "Tên đăng nhập hoặc email đã tồn tại.";
    } else if (response.status === 400) {
      message = "Thông tin nhập vào không hợp lệ.";
    }

    throw new Error(message);
  }

  return result;
}

export const accountApi = {
  login: (username, password) =>
    request("/login", { username, password }),

  register: (data) =>
    request("/register", data),
};
