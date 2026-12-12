import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PaymentTabs, Metric } from '../components/DashboardUI'
import { Feedback } from '../components/WorkspaceControls'
import { workspaceApi } from '../api/workspaceApi'
import { getAllFees } from '../../fees/services/feeApi'
import { date, feeStatuses } from '../../fees/feeUi'
import useRemote from '../hooks/useRemote'
import { formatCurrency } from '../utils/formatters'
import { cents, sumMoney } from '../utils/money'
import '../collection.css'
import './FundCollectionPage.css'

const loadFunds = (_, config) => getAllFees(config)
const loadLedger = ({ feeId }, config) => workspaceApi.fundHouseholds(feeId, config)
const statusLabels = { NOT_CONTRIBUTED: 'Chưa đóng góp', PENDING: 'Chưa đóng góp (khoản cũ)', CONTRIBUTED: 'Đã đóng góp (có thể đóng thêm)', REVIEW: 'Cần đối chiếu' }
const eligible = row => ['NOT_CONTRIBUTED', 'PENDING', 'CONTRIBUTED'].includes(row.status)

export default function FundCollectionPage({ account }) {
    const [params, setParams] = useSearchParams()
    const feeId = params.get('feeId') || ''
    const catalog = useRemote(loadFunds)
    const funds = (catalog.data ?? []).filter(f => f.feeCode === 'DONATION' && f.feeCategory === 'VOLUNTARY')
    const [busy, setBusy] = useState(false)
    const selected = funds.find(f => String(f.feeId) === feeId)
    return <div className="page-container fund-page">
        <div className="page-header"><div><div className="page-eyebrow">QUẢN LÝ THANH TOÁN</div><h2>Thu quỹ</h2>
            <p className="muted-text">Chọn quỹ và nhập trực tiếp số tiền thực nhận của từng hộ. Không cần tạo khoản thu trước.</p></div>
            <button className="btn btn-secondary" disabled={busy || catalog.loading} onClick={catalog.reload}>Làm mới danh mục</button></div>
        <PaymentTabs />
        <Feedback error={catalog.error} retry={catalog.reload}/>
        <section className="surface fund-filter">
            <label className="workspace-field"><span>Quỹ quyên góp</span>
                <select value={feeId} disabled={busy || catalog.loading} onChange={event => {
                    const value = event.target.value
                    setParams(value ? { feeId: value } : {})
                }}>
                    <option value="">{catalog.loading ? 'Đang tải quỹ…' : 'Chọn quỹ'}</option>
                    {feeId && !selected && <option value={feeId}>Quỹ #{feeId}</option>}
                    {funds.map(f => <option key={f.feeId} value={f.feeId}>{f.feeName} · #{f.feeId} · {feeStatuses[f.status] ?? f.status}</option>)}
                </select>
            </label>
            {selected && <p className="muted-text">Thời gian mở: {date(selected.openFrom)} – {date(selected.openUntil)}</p>}
            {!catalog.loading && !catalog.error && !funds.length && <p>Chưa có quỹ. Ban quản trị có thể tạo quỹ tại <Link to="/fees">Loại phí</Link>.</p>}
        </section>
        {feeId && (selected || catalog.loading || catalog.error) ? <FundLedger key={feeId} feeId={feeId} account={account} setParentBusy={setBusy}/>
            : !catalog.loading && !catalog.error && feeId ? <p className="state-box">Không tìm thấy quỹ trong danh mục.</p>
            : <p className="state-box">Vui lòng chọn một quỹ để mở sổ thu.</p>}
    </div>
}

function FundLedger({ feeId, account, setParentBusy }) {
    const ledger = useRemote(loadLedger, { feeId })
    const [amounts, setAmounts] = useState({})
    const [method, setMethod] = useState('CASH')
    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState('')
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState({})
    const lock = useRef(false)
    const rows = ledger.data?.households ?? []
    const open = ledger.data?.status === 'OPEN'
    const entered = rows.filter(row => eligible(row) && String(amounts[row.apartmentId] ?? '').trim() !== '')
    const invalid = entered.some(row => cents(amounts[row.apartmentId]) === null)
    const chosen = entered.filter(row => cents(amounts[row.apartmentId]) > 0)
    const total = sumMoney(chosen.map(row => amounts[row.apartmentId]))
    const contributed = rows.filter(row => Number(row.collectedAmount) > 0).length
    // Search and status filters never hide an entered amount from the save total.
    const visible = rows.filter(row => `${row.apartmentNumber} ${row.headName ?? ''}`.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi'))
        && (!filter || (filter === 'PENDING' ? ['NOT_CONTRIBUTED','PENDING'].includes(row.status) : row.status === filter)))
    const disabled = saving || ledger.loading || ledger.refreshing || !!ledger.error || !open

    async function save(event) {
        event.preventDefault()
        if (lock.current || disabled || invalid || !chosen.length || chosen.length > 100) return
        const items = chosen.map(row => ({ apartmentId: row.apartmentId, amount: Number(amounts[row.apartmentId]), expectedCollected: row.collectedAmount, expectedLastPaymentId: row.paymentId ?? null }))
        if (!window.confirm(`Xác nhận đã thực nhận ${formatCurrency(total)} từ ${items.length} hộ?`)) return
        lock.current = true; setSaving(true); setParentBusy(true); setMessage({})
        try {
            const result = await workspaceApi.collectFund({ feeId: Number(feeId), paymentMethod: method, items })
            setAmounts({})
            setMessage({ success: `Đã lưu ${result.receipts.length} phiếu thu · ${formatCurrency(result.totalAmount)}.` })
            window.dispatchEvent(new Event('payment-recorded'))
        } catch (error) {
            setAmounts({})
            setMessage({ error: error.status && error.status < 500 && error.status !== 408
                ? `${error.message} Danh sách đang được làm mới.`
                : 'Chưa xác định được kết quả. Không thu lại tiền; kiểm tra trạng thái và lịch sử sau khi sổ được tải lại. Chỉ nhập lại sau khi đã đối chiếu phiếu thu.' })
        } finally {
            // Refresh even on errors: a timed-out request may already have committed.
            ledger.reload(); lock.current = false; setSaving(false); setParentBusy(false)
        }
    }
    return <>
        <Feedback error={message.error || ledger.error} success={message.success} retry={ledger.reload}/>
        {ledger.loading ? <p className="state-box" role="status">Đang tải sổ quỹ…</p> : ledger.error ? null : <>
            <div className="fund-metrics">
                <Metric label="Tổng số hộ" value={rows.length} money={false} hint="Căn hộ hiện có" icon="building"/>
                <Metric label="Đã đóng góp" value={`${contributed} / ${rows.length}`} money={false} hint="Theo sổ quỹ hiện tại" icon="users"/>
                <Metric label="Tổng thực thu" value={rows.reduce((sum, row) => sum + Math.round(Number(row.collectedAmount) * 100), 0) / 100} hint="Đã ghi nhận" tone="green"/>
            </div>
            {!open && <p className="state-box">Quỹ {feeStatuses[ledger.data?.status]?.toLowerCase() ?? 'không mở'}. Chỉ được xem sổ.</p>}
            <form className="surface fund-ledger" onSubmit={save}>
                <div className="surface-heading"><div><h3>{ledger.data?.feeName}</h3><p>Hộ không tham gia: để trống hoặc nhập 0. Không phát sinh công nợ.</p></div>
                    <button type="button" className="btn btn-secondary" disabled={saving} onClick={ledger.reload}>Làm mới sổ</button></div>
                <div className="fund-toolbar">
                    <label className="workspace-field"><span>Tìm hộ</span><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Số căn hộ, chủ hộ…" /></label>
                    <label className="workspace-field"><span>Trạng thái</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Tất cả</option><option value="PENDING">Chưa đóng góp</option><option value="CONTRIBUTED">Đã đóng góp</option><option value="REVIEW">Cần đối chiếu</option></select></label>
                    <label className="workspace-field"><span>Phương thức (cho lần lưu này)</span><select value={method} disabled={disabled} onChange={e=>setMethod(e.target.value)}><option value="CASH">Tiền mặt</option><option value="BANK_TRANSFER">Chuyển khoản</option></select></label>
                    <div><span className="muted-text">Người thu</span><br/><strong>{account?.fullName || account?.username || 'Tài khoản hiện tại'}</strong></div>
                </div>
                <div className="table-responsive"><table className="data-table fund-table"><thead><tr><th>STT</th><th>Căn hộ</th><th>Chủ hộ</th><th>Đã đóng (VND)</th><th>Đóng thêm lần này (VND)</th><th>Trạng thái / Phiếu thu</th></tr></thead>
                    <tbody>{visible.map((row, index) => <tr key={row.apartmentId}>
                        <td>{index + 1}</td><td><strong>{row.apartmentNumber}</strong></td><td>{row.headName || '—'}</td>
                        <td className="text-right">{formatCurrency(row.collectedAmount)}</td>
                        <td>{eligible(row) && open ? <input className="fund-amount" type="text" inputMode="decimal" aria-label={`Số tiền căn ${row.apartmentNumber}`} placeholder="0" value={amounts[row.apartmentId] ?? ''} disabled={disabled} onChange={e=>setAmounts(old=>({...old,[row.apartmentId]:e.target.value}))} /> : '—'}</td>
                        <td><span className={`badge ${row.status === 'CONTRIBUTED' ? 'badge-paid' : 'badge-unpaid'}`}>{statusLabels[row.status] ?? row.status}</span>{row.paymentId && <small className="fund-receipt">Phiếu gần nhất #{row.paymentId}</small>}</td>
                    </tr>)}</tbody></table>{!visible.length && <p className="state-box">Không có căn hộ phù hợp.</p>}</div>
                {invalid && <p role="alert" className="fee-error">Số tiền không hợp lệ. Nhập số không có dấu phân cách hàng nghìn, tối đa 2 chữ số thập phân (dùng dấu chấm).</p>}
                {chosen.length > 100 && <p role="alert">Mỗi lần lưu tối đa 100 hộ. Hãy chia thành nhiều lần.</p>}
                <div className="fund-save"><div><strong>{chosen.length} hộ · {formatCurrency(total)}</strong><p className="muted-text">Bao gồm các hộ đã nhập ở mọi bộ lọc.</p></div>
                    <button type="button" className="btn btn-secondary" disabled={saving} onClick={()=>setAmounts({})}>Xóa số đã nhập</button>
                    <button type="submit" className="btn btn-primary" disabled={disabled || invalid || !chosen.length || chosen.length > 100}>{saving ? 'Đang ghi nhận…' : 'Lưu đóng góp'}</button></div>
            </form>
            <Link to="/payments/history">Xem lịch sử giao dịch / in phiếu thu</Link>
        </>}
    </>
}
