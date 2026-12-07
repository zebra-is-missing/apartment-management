import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import { accountApi } from "../api/accountApi";
import { saveAuthSession } from "../utils/authStorage";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    username: location.state?.username ?? "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await accountApi.login(
        form.username.trim(),
        form.password
      );

      const account = {
        id: response.id,
        username: response.username,
        fullName: response.fullName,
        email: response.email,
        role: response.role,
      };

      saveAuthSession({
        token: response.token,
        account,
      });

      onLogin?.(account);

      const targetPath = location.state?.from || "/";
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Nhập tên đăng nhập và mật khẩu tài khoản BlueMoon."
    >
      {location.state?.registered && (
        <div className="alert alert-success" role="status">
          {location.state.registered === "PENDING"
            ? "Đã gửi yêu cầu. Bạn có thể đăng nhập sau khi Ban quản trị duyệt."
            : "Đã thiết lập Ban quản trị. Bạn có thể đăng nhập ngay."}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <label className="auth-field">
          Tên đăng nhập
          <input
            required
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
            value={form.username}
            onChange={(e) =>
              setForm({ ...form, username: e.target.value })
            }
          />
        </label>

        <label className="auth-field">
          Mật khẩu
          <input
            required
            type="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
          />
        </label>

        <button
          type="submit"
          className="btn btn-primary auth-submit"
          disabled={loading}
        >
          {loading ? "Đang kiểm tra…" : "Đăng nhập"}
        </button>
      </form>

      <div className="auth-footer">
        Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
      </div>
    </AuthLayout>
  );
}
