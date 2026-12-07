import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import PaymentIcon from '../features/payment/components/PaymentIcon'
import useRemote from '../features/payment/hooks/useRemote'
import { workspaceApi } from '../features/payment/api/workspaceApi'
import { readableLabel } from '../features/payment/utils/labels'
import { getRoleLabel, isAdminRole } from '../features/account/utils/roles'
import './Dashboard.css'
import './PaymentMotion.css'

const pages = [
  { path: '/', label: 'Bảng điều khiển', icon: 'grid', group: 'TỔNG QUAN' },
  { path: '/apartments', label: 'Căn hộ', icon: 'building', group: 'QUẢN LÝ' },
  { path: '/fees', label: 'Loại phí & Khoản thu', icon: 'debt' },
  { path: '/residents', label: 'Cư dân', icon: 'users', mock: true },
  { path: '/payments', label: 'Tổng quan thanh toán', icon: 'wallet', group: 'TÀI CHÍNH' },
  { path: '/payments/fees', label: 'Thu phí căn hộ', icon: 'debt' },
  { path: '/payments/history', label: 'Lịch sử giao dịch', icon: 'history' },
  { path: '/reports', label: 'Báo cáo', icon: 'chart', group: 'PHÂN TÍCH' },
  { path: '/settings', label: 'Cài đặt', icon: 'settings', group: 'HỆ THỐNG', mock: true, adminOnly: true },
]

function getInitials(account) {
  const source = (account?.fullName || account?.username || 'BM').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export default function MainLayout({ account, onLogout }) {
  const [collapsed, setCollapsed] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [profile, setProfile] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const catalog = useRemote(workspaceApi.options)

  const isAdmin = isAdminRole(account?.role)
  const visiblePages = pages.filter((p) => !p.adminOnly || isAdmin)

  const current =
    visiblePages.find((p) => p.path === location.pathname) ??
    visiblePages.find(
      (p) =>
        p.path ===
        (['/payments/collect', '/payments/debts'].includes(location.pathname)
          ? '/payments/fees'
          : '/reports')
    )

  const normalize = (value) =>
    String(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .toLowerCase()

  const results = (catalog.data?.apartments ?? [])
    .filter((row) =>
      normalize(`${row.id} ${row.label}`).includes(normalize(search))
    )
    .slice(0, 12)

  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setProfile(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const roleLabel = getRoleLabel(account?.role)
  const displayName = account?.fullName || account?.username || 'Tài khoản'

  return (
    <div className={`app-shell dashboard-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <a className="skip-content" href="#payment-content">
        Đến nội dung chính
      </a>

      <aside className="sidebar" id="payment-navigation">
        <NavLink to="/" className="brand">
          <span className="brand-emblem">
            <PaymentIcon name="building" size={26} />
          </span>
          <div className="brand-copy">
            <h1>BlueMoon</h1>
            <small>Residence</small>
          </div>
        </NavLink>

        <nav className="nav-menu" aria-label="Điều hướng hệ thống">
          {visiblePages
            .filter((p) => !p.mock)
            .map((p) => (
              <div className="nav-group-item" key={p.path}>
                {p.group && <div className="nav-section-title">{p.group}</div>}
                <NavLink
                  to={p.path}
                  end
                  title={p.label}
                  className={({ isActive }) =>
                    `nav-item ${
                      isActive ||
                      (p.path === '/payments/fees' &&
                        ['/payments/collect', '/payments/debts'].includes(
                          location.pathname
                        )) ||
                      (p.path === '/reports' &&
                        location.pathname === '/payments/statistics')
                        ? 'active'
                        : ''
                    }`
                  }
                >
                  <PaymentIcon name={p.icon} />
                  <span className="nav-label">{p.label}</span>
                </NavLink>
              </div>
            ))}

          <details className="mock-navigation" open={current?.mock}>
            <summary>Mô phỏng giao diện</summary>
            {visiblePages
              .filter((p) => p.mock)
              .map((p) => (
                <div className="nav-group-item" key={p.path}>
                  {p.group && <div className="nav-section-title">{p.group}</div>}
                  <NavLink
                    to={p.path}
                    end
                    title={`${p.label} · mô phỏng`}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <PaymentIcon name={p.icon} />
                    <span className="nav-label">{p.label}</span>
                    <span className="nav-mock">Mẫu</span>
                  </NavLink>
                </div>
              ))}
          </details>
        </nav>

        <div className="sidebar-scope-note">
          {isAdmin
            ? 'Quyền Ban quản trị: toàn quyền quản lý dữ liệu và thu phí.'
            : 'Quyền Người thu tiền: thu tiền và xem dữ liệu (chỉ đọc).'}
        </div>
        <div className="sidebar-footer">Hệ thống quản lý chung cư · {roleLabel}</div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-context">
            <button
              className="icon-btn sidebar-toggle"
              aria-controls="payment-navigation"
              aria-expanded={!collapsed}
              aria-label={
                collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
              }
              onClick={() => setCollapsed((v) => !v)}
            >
              <PaymentIcon name="menu" />
            </button>

            <nav className="topbar-breadcrumb" aria-label="Đường dẫn">
              <NavLink to="/">
                <PaymentIcon name="building" /> BlueMoon
              </NavLink>
              <PaymentIcon name="chevron" size={14} />
              <strong aria-current="page">{current?.label}</strong>
            </nav>
          </div>

          <div className="topbar-tools">
            <button className="header-search" onClick={() => setSearchOpen(true)}>
              <PaymentIcon name="search" />
              <span>Tìm căn hộ…</span>
              <kbd>⌘K</kbd>
            </button>

            <div className="profile-area">
              <button
                className="profile-button"
                aria-expanded={profile}
                onClick={() => setProfile((v) => !v)}
              >
                <span className="avatar-demo">{getInitials(account)}</span>

                <span>
                  <strong>{displayName}</strong>
                  <small>{roleLabel}</small>
                </span>

                <PaymentIcon name="chevron" size={14} />
              </button>

              {profile && (
                <div className="profile-popover">
                  <strong>{displayName}</strong>
                  <p>
                    @{account?.username} · Vai trò: <strong>{roleLabel}</strong>
                    <br />
                    {isAdmin
                      ? 'Có đầy đủ quyền quản lý và thu phí.'
                      : 'Chỉ được thu tiền và xem dữ liệu.'}
                  </p>

                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      onLogout()
                      setProfile(false)
                      navigate('/login', { replace: true })
                    }}
                  >
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          className={`main-content ${
            location.pathname.startsWith('/payments') ||
            location.pathname === '/reports' ||
            location.pathname === '/'
              ? 'payment-motion'
              : ''
          }`}
          id="payment-content"
          tabIndex={-1}
        >
          <Outlet key={location.pathname} />
        </main>

        <footer className="app-footer">
          <span>BlueMoon Residence · Hệ thống quản lý chung cư</span>
          <span>
            Vai trò: {roleLabel} ·{' '}
            {isAdmin ? 'Toàn quyền quản lý' : 'Thu tiền & xem dữ liệu'}
          </span>
        </footer>
      </div>

      {searchOpen && (
        <div className="modal-backdrop" onClick={() => setSearchOpen(false)}>
          <section
            className="modal-card search-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="search-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="search-title">Tìm căn hộ trong hệ thống</h3>
              <button
                className="icon-btn"
                aria-label="Đóng tìm kiếm"
                onClick={() => setSearchOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <label className="search-control">
                <PaymentIcon name="search" />
                <input
                  autoFocus
                  placeholder="Nhập tên hoặc mã căn hộ…"
                  aria-label="Tìm căn hộ thật"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              {catalog.loading ? (
                <p>Đang tải danh mục…</p>
              ) : catalog.error ? (
                <div role="alert">
                  <p>{catalog.error}</p>
                  <button className="btn btn-secondary" onClick={catalog.reload}>
                    Thử lại
                  </button>
                </div>
              ) : results.length ? (
                results.map((row) => (
                  <button
                    className="search-result"
                    key={row.id}
                    onClick={() => {
                      setSearchOpen(false)
                      setSearch('')
                      navigate(`/payments/collect?apartmentId=${row.id}`)
                    }}
                  >
                    <span className="fee-icon tone-purple">
                      <PaymentIcon name="building" />
                    </span>
                    <span>
                      Căn {readableLabel(row.label)}
                      <small>Mở khoản thu thực tế · mã {row.id}</small>
                    </span>
                    <PaymentIcon name="chevron" size={16} />
                  </button>
                ))
              ) : (
                <div className="state-box">Không tìm thấy căn hộ.</div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
