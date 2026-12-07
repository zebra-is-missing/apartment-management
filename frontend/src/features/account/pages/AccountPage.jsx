import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { accountApi } from "../api/accountApi";
import { saveAuthSession } from "../utils/authStorage";
import { getRoleLabel, ROLES } from "../utils/roles";

const statusLabels = { ACTIVE: "Đang hoạt động", PENDING: "Chờ duyệt", LOCKED: "Đã khóa" };

const profileFields = [
  { name: "fullName", label: "Họ và tên", autoComplete: "name", required: true, maxLength: 100 },
  { name: "username", label: "Tên đăng nhập", autoComplete: "username", required: true, minLength: 3, maxLength: 50 },
  { name: "email", label: "Email", type: "email", autoComplete: "email", required: true, maxLength: 100 },
  { name: "phone", label: "Số điện thoại", type: "tel", autoComplete: "tel", maxLength: 20 },
];

function ProfileFields({ profile = {} }) {
  return profileFields.map(({ name, label, ...options }) => (
    <label key={name} className="auth-field">
      {label}
      <input name={name} defaultValue={profile[name] ?? ""} {...options} />
    </label>
  ));
}

export default function AccountPage({ isAdmin, account }) {
  const [params] = useSearchParams();
  const requested = params.get("tab");
  const tab = requested === "password" || (requested === "manage" && isAdmin) ? requested : "profile";
  return <AccountSection key={tab} tab={tab} account={account} isAdmin={isAdmin} />;
}

function AccountSection({ tab, isAdmin, account }) {
  const [profile, setProfile] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [setupAvailable, setSetupAvailable] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const current = await accountApi.getProfile();
        if (!ignore) setProfile(current);
        if (isAdmin && tab === "manage") {
          const list = await accountApi.listAccounts();
          if (!ignore) setAccounts(list);
        } else if (!isAdmin && tab === "profile") {
          const available = await accountApi.adminSetupAvailable();
          if (!ignore) setSetupAvailable(available);
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      }
    }
    load();
    return () => { ignore = true; };
  }, [isAdmin, account.id, tab]);

  async function perform(action, successMessage) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(successMessage);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  function applySession(session) {
    setProfile(session.account);
    saveAuthSession(session);
    setAccounts((list) => list.map((item) => item.id === session.account.id ? session.account : item));
  }

  function setupFirstAdmin(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("setupCode");
    perform(async () => {
      applySession(await accountApi.setupFirstAdmin(code));
      setSetupAvailable(false);
    }, "Đã kích hoạt quyền Ban quản trị.");
  }

  function updateProfile(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    perform(async () => applySession(await accountApi.updateProfile(data)), "Đã cập nhật thông tin.");
  }

  function changePassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { currentPassword, newPassword, confirmation } = Object.fromEntries(new FormData(form));
    if (newPassword !== confirmation) {
      setMessage("");
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    perform(async () => {
      applySession(await accountApi.changePassword({ currentPassword, newPassword }));
      form.reset();
    }, "Đã đổi mật khẩu. Các phiên đăng nhập trước đã hết hiệu lực.");
  }

  function createAccount(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    perform(async () => {
      const created = await accountApi.createAccount(data);
      setAccounts((list) => [...list, created]);
      form.reset();
    }, "Đã tạo tài khoản.");
  }

  function changeStatus(target, status) {
    if (status === "LOCKED" && !window.confirm(`Khóa tài khoản ${target.username}? Tài khoản sẽ mất quyền truy cập và lịch sử nghiệp vụ được giữ lại.`)) return;
    perform(async () => {
      const updated = await accountApi.updateStatus(target.id, status);
      setAccounts((list) => list.map((item) => item.id === updated.id ? updated : item));
    }, status === "ACTIVE" ? "Đã kích hoạt tài khoản." : "Đã khóa tài khoản.");
  }

  function changeRole(target, role) {
    if (!window.confirm(`Đổi vai trò của ${target.username} thành ${getRoleLabel(role)}?`)) return;
    perform(async () => {
      const updated = await accountApi.updateRole(target.id, role);
      setAccounts((list) => list.map((item) => item.id === updated.id ? updated : item));
    }, "Đã cập nhật vai trò.");
  }

  const managing = isAdmin && tab === "manage";

  return (
    <div className="page-container">
      <header className="page-header"><h2>{{ profile: "Hồ sơ cá nhân", password: "Đổi mật khẩu", manage: "Nhân sự và phân quyền" }[tab]}</h2></header>
      {error && <p role="alert" className="auth-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!managing && (profile ? (
        <section className="surface padded" style={{ marginBottom: 20 }}>
          {tab === "profile" ? <>
          <h3>Thông tin đăng nhập</h3>
          <p>Vai trò <strong>{getRoleLabel(profile.role)}</strong></p>
          <form className="auth-form" onSubmit={updateProfile} key={`${profile.id}:${profile.username}`}>
            <ProfileFields profile={profile} />
            <button className="btn btn-primary" disabled={pending}>Lưu thông tin</button>
          </form>
          </> : (
          <form className="auth-form" onSubmit={changePassword}>
            <label className="auth-field">
              Mật khẩu hiện tại
              <input name="currentPassword" type="password" autoComplete="current-password" required maxLength={72} />
            </label>
            <label className="auth-field">
              Mật khẩu mới
              <input name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
            </label>
            <label className="auth-field">
              Xác nhận mật khẩu mới
              <input name="confirmation" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
            </label>
            <button className="btn btn-primary" disabled={pending}>Đổi mật khẩu</button>
          </form>
          )}
        </section>
      ) : !error && <p role="status">Đang tải thông tin tài khoản…</p>)}
      {!isAdmin && setupAvailable && (
        <section className="surface padded" style={{ marginBottom: 20 }}>
          <h3>Thiết lập Ban quản trị</h3>
          <p>Nhập mã do người vận hành cung cấp để cấp quyền cho tài khoản đang đăng nhập.</p>
          <form className="auth-form" onSubmit={setupFirstAdmin}>
            <label className="auth-field">
              Mã thiết lập
              <input name="setupCode" type="password" autoComplete="off" required maxLength={256} />
            </label>
            <button className="btn btn-primary" disabled={pending}>Kích hoạt quyền Ban quản trị</button>
          </form>
        </section>
      )}
      {managing && (
        <section className="surface padded" style={{ marginBottom: 20 }}>
          <details>
            <summary>Tạo tài khoản nhân viên</summary>
            <form className="auth-form" onSubmit={createAccount}>
            <ProfileFields />
            <label className="auth-field">
              Mật khẩu ban đầu
              <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
            </label>
            <label className="auth-field">
              Vai trò
              <select name="role" defaultValue={ROLES.COLLECTOR}>
                <option value={ROLES.COLLECTOR}>Người thu tiền</option>
                <option value={ROLES.ADMIN}>Ban quản trị</option>
              </select>
            </label>
              <button className="btn btn-primary" disabled={pending}>Tạo tài khoản</button>
            </form>
          </details>
          <h3>Yêu cầu đăng ký và tài khoản</h3>
          <div className="table-responsive">
            <table className="data-table">
              <thead><tr><th>Tên đăng nhập</th><th>Họ và tên</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                {accounts.map((item) => {
                  const nextRole = item.role === ROLES.ADMIN ? ROLES.COLLECTOR : ROLES.ADMIN;
                  return (
                    <tr key={item.id}>
                      <td>{item.username}</td><td>{item.fullName}</td><td>{getRoleLabel(item.role)}</td>
                      <td>{statusLabels[item.status] ?? item.status}</td>
                      <td>
                        {item.id === account.id ? "Tài khoản của bạn" : (
                          <div className="apartment-section-actions">
                            {item.status === "PENDING" && (
                              <button type="button" className="btn btn-primary btn-sm" disabled={pending}
                                onClick={() => changeStatus(item, "ACTIVE")}>Duyệt</button>
                            )}
                            {item.status === "ACTIVE" && (
                              <button type="button" className="btn btn-secondary btn-sm" disabled={pending}
                                onClick={() => changeRole(item, nextRole)}>
                                Chuyển thành {getRoleLabel(nextRole)}
                              </button>
                            )}
                            {["ACTIVE", "PENDING"].includes(item.status) && (
                              <button type="button" className="btn btn-secondary btn-sm" disabled={pending}
                                onClick={() => changeStatus(item, "LOCKED")}>Khóa</button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
