
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import { accountApi } from "../api/accountApi";

export default function LoginPage({ onLogin }) {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        username: "",
        password: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const location = useLocation();

    async function handleSubmit(event) {
        event.preventDefault();
        setLoading(true);
        setError("");

        try {
            const account = await accountApi.login(
                form.username.trim(),
                form.password
            );

            // Chỉ giữ thông tin hiển thị trong React.
            // Đây chưa phải phiên xác thực an toàn.
            onLogin?.({
                id: account.id,
                username: account.username,
                role: account.role,
            });

            navigate("/", { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout
            title="Đăng nhập"
            subtitle="Chào mừng trở lại hệ thống quản lý BlueMoon."
        >
            {location.state?.registered && (
                <div className="alert alert-success" role="status">
                    Đăng ký thành công! Hãy đăng nhập để tiếp tục.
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
                    {loading ? "Đang kiểm tra..." : "Đăng nhập"}
                </button>
            </form>

            <div className="auth-footer">
                Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
            </div>
        </AuthLayout>
    );
}
