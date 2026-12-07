import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import { accountApi } from "../api/accountApi";
import { saveAuthSession } from "../utils/authStorage";
import { ROLE_OPTIONS, ROLES } from "../utils/roles";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();

  const initialRole =
    location.state?.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.COLLECTOR;

  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [form, setForm] = useState({
    username: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeRoleInfo =
    ROLE_OPTIONS.find((item) => item.id === selectedRole) ?? ROLE_OPTIONS[0];

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await accountApi.login(
        form.username.trim(),
        form.password,
        selectedRole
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
      subtitle="Chọn vai trò đăng nhập vào hệ thống quản lý BlueMoon."
    >
      {location.state?.registered && (
        <div className="alert alert-success" role="status">
          Đăng ký thành công! Hãy đăng nhập bằng vai trò đã chọn.
        </div>
      )}

      <div className="actor-tabs" role="tablist" aria-label="Chọn vai trò đăng nhập">
        {ROLE_OPTIONS.map((roleOption) => (
          <button
            key={roleOption.id}
            type="button"
            role="tab"
            aria-selected={selectedRole === roleOption.id}
            className={`actor-tab ${
              selectedRole === roleOption.id ? "is-active" : ""
            }`}
            onClick={() => {
              setSelectedRole(roleOption.id);
              setError("");
            }}
          >
            {roleOption.label}
          </button>
        ))}
      </div>

      <p className="actor-role-hint">
        <strong>{activeRoleInfo.label}:</strong> {activeRoleInfo.description}
      </p>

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
          {loading
            ? "Đang kiểm tra..."
            : `Đăng nhập (${activeRoleInfo.shortLabel})`}
        </button>
      </form>

      <div className="auth-footer">
        Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
      </div>
    </AuthLayout>
  );
}
