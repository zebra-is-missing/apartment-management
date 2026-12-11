import { NavLink, useLocation } from 'react-router-dom'
import PaymentIcon from './PaymentIcon'
import { formatCurrency } from '../utils/formatters'

export function PaymentTabs() {
    const location = useLocation()
    const tabs = [
        ['/payments/fees', 'Thu phí định kỳ', 'debt'],
        ['/payments/debts', 'Công nợ & quá hạn', 'wallet'],
    ]
    return <nav className="payment-tabs" aria-label="Khoản thu và công nợ">{tabs.map(([url, label, icon]) => <NavLink key={url} to={url} end className={({ isActive }) => isActive || (url === '/payments/fees' && location.pathname === '/payments/collect') ? 'active' : ''}><PaymentIcon name={icon} size={18}/>{label}</NavLink>)}</nav>
}
export function Metric({ label, value, hint, icon = 'wallet', tone = 'purple', loading, error, money = true }) {
    return <section className={`metric metric-${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><PaymentIcon name={icon} size={22}/></span></div><strong className="metric-value">{loading ? 'Đang tải…' : error ? '—' : money ? formatCurrency(value) : value}</strong><p>{hint}</p></section>
}
export function Progress({ value, label }) {
    return <div className="ui-progress" role="progressbar" aria-label={label} aria-valuenow={Math.max(0,Math.min(100,Number(value)||0))} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${Math.max(0,Math.min(100,Number(value)||0))}%`}}/></div>
}
export function MockNotice() { return <div className="mock-notice"><span className="badge badge-voluntary">Mô phỏng</span> Dữ liệu minh họa cho giao diện · không ghi vào database và không tham gia số liệu Payment.</div> }
