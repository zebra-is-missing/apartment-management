import { FeeSticker } from '../components/FeeVisuals'
import { PaymentTabs } from '../components/DashboardUI'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import { readableLabel } from '../utils/labels'
import { formatCurrency, formatDate } from '../utils/formatters'
import { sumMoney } from '../utils/money'
import { downloadWorkbook } from '../utils/xlsx'

export default function PaymentDebtPage() {
    const catalog = useRemote(workspaceApi.options)
    const [filters, setFilters] = useState({ apartmentId: '', group: '', period: '' })
    const location = useLocation()
    const navigate = useNavigate()
    const overdueOnly = new URLSearchParams(location.search).get('overdue') === 'true'
    const setOverdueOnly = checked => {
        const params = new URLSearchParams(location.search)
        if (checked) params.set('overdue', 'true')
        else params.delete('overdue')
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: true })
    }
    const records = useRemote(workspaceApi.obligations, Object.fromEntries(Object.entries(filters).filter(([, value]) => value)))
    const rows = (records.data ?? []).filter(row => row.requirement === 'MANDATORY' && Number(row.outstandingAmount) > 0 && (!overdueOnly || row.overdue))
    const update = (key, value) => setFilters(previous => ({ ...previous, [key]: value }))
    const debt = sumMoney(rows.map(row => row.outstandingAmount))
    const overdueDebt = sumMoney(rows.filter(row => row.overdue).map(row => row.outstandingAmount))
    const exportDebt = () => downloadWorkbook('cong-no-can-ho.xlsx', { title: 'BLUEMOON · CÔNG NỢ PHÍ BẮT BUỘC', subtitle: `Theo bộ lọc hiện tại · ${overdueOnly ? 'Chỉ quá hạn' : 'Tất cả công nợ'} · Không bao gồm đóng góp tự nguyện`, columns: [{ key: 'apartmentNumber', label: 'Căn hộ' }, { key: 'feeName', label: 'Khoản thu' }, { key: 'feePeriod', label: 'Kỳ thu' }, { key: 'dueDate', label: 'Hạn đóng' }, { key: 'amountDue', label: 'Phải đóng', type: 'money' }, { key: 'collectedAmount', label: 'Đã thu', type: 'money' }, { key: 'outstandingAmount', label: 'Còn thiếu', type: 'money' }, { key: 'overdueDays', label: 'Số ngày quá hạn' }], rows: rows.map(row => ({ ...row, apartmentNumber: readableLabel(row.apartmentNumber), feeName: readableLabel(row.feeName), dueDate: formatDate(row.dueDate) })) })
    return <div className="page-container"><div className="page-header"><div><div className="page-eyebrow">THEO DÕI THANH TOÁN</div><h2>Công nợ & quá hạn</h2><p className="muted-text">Chỉ theo dõi các khoản bắt buộc đã được lập. Không tính nợ cho đóng góp tự nguyện.</p></div><div className="page-actions"><button className="btn btn-secondary" disabled={records.loading || !!records.error} onClick={exportDebt}>Xuất Excel</button><Link className="btn btn-primary" to="/payments/collect">Thu phí</Link></div></div>
        <PaymentTabs />
        <Feedback error={catalog.error || records.error} retry={() => { records.reload(); catalog.reload() }} />
        <div className="workspace-filters"><SelectField label="Căn hộ" value={filters.apartmentId} onChange={v => update('apartmentId', v)} options={catalog.data?.apartments} /><SelectField label="Loại phí" value={filters.group} onChange={v => update('group', v)} options={catalog.data?.groups?.filter(g => g.id !== 'CONTRIBUTION')} /><SelectField label="Kỳ thu" value={filters.period} onChange={v => update('period', v)} options={catalog.data?.periods} /><label className="checkbox-field"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ khoản quá hạn</label></div>
        <div className="stats-grid">{[{ label: 'Còn phải thu', value: debt }, { label: 'Trong đó đã quá hạn', value: overdueDebt }, { label: 'Căn hộ còn nợ', value: new Set(rows.map(row => row.apartmentId)).size, count: true }].map(card => <section className="stat-card" key={card.label}><span className="stat-title">{card.label}</span><strong className="stat-value">{records.loading ? 'Đang tải…' : records.error ? '—' : card.count ? card.value : formatCurrency(card.value)}</strong></section>)}</div>
        <section className="table-card">{records.loading ? <div className="state-box">Đang tải công nợ…</div> : records.error ? <div className="state-box">Không thể tải công nợ.</div> : !rows.length ? <div className="state-box">Không có công nợ phù hợp với bộ lọc.</div> : <div className="table-responsive"><table className="data-table"><thead><tr><th>Căn hộ</th><th>Khoản thu</th><th>Kỳ thu</th><th>Hạn đóng</th><th>Trạng thái</th><th className="text-right">Còn thiếu</th></tr></thead><tbody>{rows.map(row => <tr key={row.apartmentFeeId}><td><strong>{readableLabel(row.apartmentNumber)}</strong></td><td><div className="fee-label"><FeeSticker group={row.feeGroup} name={row.feeName}/><span>{readableLabel(row.feeName)}</span></div></td><td>{row.feePeriod}</td><td>{formatDate(row.dueDate)}</td><td>{row.overdue ? <span className="overdue-text">Quá hạn {row.overdueDays} ngày</span> : 'Trong hạn'}</td><td className="text-right">{formatCurrency(row.outstandingAmount)}</td></tr>)}</tbody></table></div>}</section>
    </div>
}
