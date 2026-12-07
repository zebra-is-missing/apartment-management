import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import { accountApi } from "../api/accountApi";

const initialForm = {
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
  fullName: "",
  phone: "",
  setupCode: "",
};

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    const username = form.username.trim();
    const email = form.email.trim();
    const fullName = form.fullName.trim();

    if (username.length < 3 || username.length > 50) {
      setError("Tên đăng nhập phải có từ 3 đến 50 ký tự.");
      return;
    }

    if (form.password.length < 8 || form.password.length > 72) {
      setError("Mật khẩu phải có từ 8 đến 72 ký tự.");
      return;
    }

    if (!fullName) {
      setError("Vui lòng nhập họ và tên.");
      return;
    }

    setLoading(true);

    try {
      const result = await accountApi.register({
        username,
        email,
        password: form.password,
        fullName,
        phone: form.phone.trim(),
        ...(form.setupCode.trim() ? { setupCode: form.setupCode.trim() } : {}),
      });

      navigate("/login", {
        replace: true,
        state: { registered: result.status, username },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Tạo tài khoản"
      subtitle="Gửi yêu cầu tài khoản để Ban quản trị xác minh và kích hoạt."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <label className="auth-field">
          Họ và tên
          <input
            required
            maxLength={100}
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => updateField("fullName", e.target.value)}
            placeholder="Nhập họ và tên"
          />
        </label>

        <label className="auth-field">
          Tên đăng nhập
          <input
            required
            minLength={3}
            maxLength={50}
            autoComplete="username"
            value={form.username}
            onChange={(e) => updateField("username", e.target.value)}
            placeholder="Tối thiểu 3 ký tự"
          />
        </label>

        <label className="auth-field">
          Email
          <input
            required
            type="email"
            maxLength={100}
            autoComplete="email"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="example@gmail.com"
          />
        </label>

        <label className="auth-field">
          Số điện thoại
          <input
            type="tel"
            maxLength={20}
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="Không bắt buộc"
          />
        </label>

        <label className="auth-field">
          Mật khẩu
          <input
            required
            type="password"
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => updateField("password", e.target.value)}
            placeholder="Từ 8 đến 72 ký tự"
          />
        </label>

        <label className="auth-field">
          Xác nhận mật khẩu
          <input
            required
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(e) => updateField("confirmPassword", e.target.value)}
            placeholder="Nhập lại mật khẩu"
          />
        </label>

        <details>
          <summary>Thiết lập Ban quản trị lần đầu</summary>
          <label className="auth-field">
            Mã thiết lập do người vận hành cung cấp
            <input type="password" maxLength={256} autoComplete="off" value={form.setupCode}
              onChange={(event) => updateField("setupCode", event.target.value)} />
          </label>
        </details>

        <button
          type="submit"
          className="btn btn-primary auth-submit"
          disabled={loading}
        >
          {loading ? "Đang đăng ký..." : "Đăng ký"}
        </button>
      </form>

      <div className="auth-footer">
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </div>
    </AuthLayout>
  );
}
