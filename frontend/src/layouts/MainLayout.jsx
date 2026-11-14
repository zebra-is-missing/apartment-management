import { NavLink, Outlet } from 'react-router-dom'

export default function MainLayout() {
    return <div className="app-shell">
        <aside className="sidebar"><div className="brand"><span className="brand-dot" /><div><h1>BlueMoon</h1><small>Quản lý chung cư</small></div></div>
            <nav className="nav-menu"><div className="nav-section-title">TÀI CHÍNH & THU PHÍ</div>
                {[['collect', 'Thu phí căn hộ'], ['debts', 'Công nợ & quá hạn'], ['history', 'Lịch sử thanh toán'], ['statistics', 'Thống kê thu phí']].map(([path, label]) => <NavLink key={path} to={`/payments/${path}`} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>{label}</NavLink>)}
            </nav><div className="sidebar-footer"><span className="brand-dot" /> BlueMoon Management</div>
        </aside>
        <div className="main-area"><header className="topbar"><span className="topbar-title">Hệ thống quản lý chung cư</span><span className="user-pill">Quản lý thu phí</span></header><main className="main-content"><Outlet /></main></div>
    </div>
}
