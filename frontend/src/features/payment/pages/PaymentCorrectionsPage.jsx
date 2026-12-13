import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ModalDialog from '../../../components/ui/ModalDialog'
import { workspaceApi } from '../api/workspaceApi'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import useRemote from '../hooks/useRemote'
import { formatCurrency, formatDateTime } from '../utils/formatters'

const actions = { CANCEL_PAYMENT: 'Hủy phiếu thu', DELETE_CHARGE: 'Xóa khoản thu' }
const actionOptions = Object.entries(actions).map(([id, label]) => ({ id, label }))

function readSnapshot(value) {
    try { return JSON.parse(value) ?? {} }
    catch { return {} }
}

function CorrectionDetail({ item, onDismiss }) {
    const { snapshot } = item
    const cancelling = item.actionType === 'CANCEL_PAYMENT'
    const charges = cancelling ? snapshot.items ?? [] : [{ charge: snapshot, amountPaid: snapshot.amountDue }]
    return <ModalDialog className="receipt-dialog" title={`Điều chỉnh #${item.auditId}`} onDismiss={onDismiss}>
        <dl className="receipt-fields">
            <div><dt>Thao tác</dt><dd>{actions[item.actionType]}</dd></div>
            <div><dt>Chứng từ gốc</dt><dd>#{item.originalId}</dd></div>
            <div><dt>Căn hộ</dt><dd>{snapshot.apartmentNumber || `#${item.apartmentId}`}</dd></div>
            <div><dt>Người thực hiện</dt><dd>{item.actorName}</dd></div>
            <div><dt>Thời gian</dt><dd>{formatDateTime(item.correctedAt)}</dd></div>
            <div><dt>Trạng thái</dt><dd>{cancelling ? 'Đã hủy' : 'Đã xóa khoản thu'}</dd></div>
            {cancelling && <div><dt>Người thu ban đầu</dt><dd>{snapshot.collectorName || '—'}</dd></div>}
            {cancelling && <div><dt>Ngày thu ban đầu</dt><dd>{formatDateTime(snapshot.paidAt?.replace(' ', 'T'))}</dd></div>}
        </dl>
        <p className="correction-reason"><strong>Lý do</strong> {item.reason}</p>
        <h4>Thông tin lưu trước điều chỉnh</h4>
        <div className="table-responsive">
            <table className="data-table"><thead><tr><th>Khoản thu</th><th>Kỳ</th><th>Số tiền</th><th>Trạng thái cũ</th></tr></thead>
                <tbody>{charges.map((entry, index) => <tr key={entry.charge?.apartmentFeeId ?? index}>
                    <td>{entry.charge?.feeName || '—'}</td><td>{entry.charge?.feePeriod || '—'}</td>
                    <td>{entry.amountPaid == null ? '—' : formatCurrency(entry.amountPaid)}</td>
                    <td>{{ PAID: 'Đã thanh toán', UNPAID: 'Chưa thanh toán', OVERDUE: 'Quá hạn', PARTIAL: 'Thanh toán một phần' }[entry.charge?.paymentStatus] || '—'}</td>
                </tr>)}</tbody>
            </table>
        </div>
    </ModalDialog>
}

export default function PaymentCorrectionsPage() {
    const [search, setSearch] = useSearchParams()
    const [page, setPage] = useState(0)
    const [detail, setDetail] = useState(null)
    const [apartment, setApartment] = useState(search.get('apartmentId') || '')
    const [action, setAction] = useState(search.get('action') || '')
    const catalog = useRemote(workspaceApi.options)
    const { data, loading, error, reload } = useRemote(workspaceApi.corrections, { ...Object.fromEntries(search), page })
    const rows = (data ?? []).map(row => ({ ...row, snapshot: readSnapshot(row.snapshot) }))

    function apply(event) {
        event.preventDefault()
        setPage(0)
        const values = [...new FormData(event.currentTarget), ['apartmentId', apartment], ['action', action]]
        setSearch(values.map(([key, value]) => [key, value.trim()]).filter(([, value]) => value))
    }

    function reset() {
        setSearch({})
        setPage(0)
        setApartment('')
        setAction('')
    }

    return <div className="page-container payment-corrections">
        <div className="page-header"><div><h2>Nhật ký điều chỉnh tài chính</h2>
            <p className="muted-text">Tra cứu các phiếu đã hủy và khoản thu đã xóa.</p></div>
            <div className="page-actions"><Link className="btn btn-secondary" to="/payments/history">Lịch sử thanh toán</Link></div>
        </div>
        <section className="surface padded">
            <form className="workspace-filters" key={search.toString()} onSubmit={apply}>
                <label className="workspace-field">Tìm theo mã, căn hộ hoặc lý do
                    <input name="search" defaultValue={search.get('search') || search.get('originalId') || ''} />
                </label>
                <SelectField label="Loại thao tác" value={action} onChange={setAction} options={actionOptions} />
                <SelectField label="Căn hộ" value={apartment} onChange={setApartment} options={catalog.data?.apartments} />
                <label className="workspace-field">Người thực hiện<input name="actor" defaultValue={search.get('actor') || ''} /></label>
                <label className="workspace-field">Từ ngày<input name="from" type="date" defaultValue={search.get('from') || ''} /></label>
                <label className="workspace-field">Đến ngày<input name="to" type="date" defaultValue={search.get('to') || ''} /></label>
                <div className="page-actions"><button className="btn btn-primary">Lọc nhật ký</button>
                    <button className="btn btn-secondary" type="button" onClick={reset}>Xóa bộ lọc</button></div>
            </form>
        </section>
        {catalog.error && <Feedback error={catalog.error} retry={catalog.reload} />}
        {loading ? <p className="state-box" role="status">Đang tải nhật ký…</p>
            : error ? <Feedback error={error} retry={reload} />
            : rows.length ? <section className="table-card"><div className="table-responsive" tabIndex={0} role="region" aria-label="Bảng nhật ký điều chỉnh">
                <table className="data-table"><thead><tr><th>Điều chỉnh</th><th>Chứng từ / Căn hộ</th>
                    <th>Người thực hiện</th><th>Lý do</th><th>Số tiền</th><th>Trạng thái</th><th>Chi tiết</th></tr></thead>
                    <tbody>{rows.map(row => <tr key={row.auditId}>
                        <td><strong>#{row.auditId}</strong><div>{actions[row.actionType] ?? row.actionType}</div></td>
                        <td><strong>#{row.originalId}</strong><div>{row.snapshot.apartmentNumber || `#${row.apartmentId}`}</div></td>
                        <td>{row.actorName}<div className="muted-text">{formatDateTime(row.correctedAt)}</div></td>
                        <td className="correction-reason">{row.reason}</td>
                        <td>{(row.actionType === 'CANCEL_PAYMENT' ? row.refundAmount : row.snapshot.amountDue) == null ? '—'
                            : formatCurrency(row.actionType === 'CANCEL_PAYMENT' ? row.refundAmount : row.snapshot.amountDue)}</td>
                        <td>{row.actionType === 'CANCEL_PAYMENT' ? 'Đã hủy' : 'Đã xóa'}</td>
                        <td><button className="btn btn-secondary btn-sm" onClick={() => setDetail(row)}>Chi tiết</button></td>
                    </tr>)}</tbody>
                </table>
            </div></section> : <p className="state-box">Không có điều chỉnh phù hợp.</p>}
        {!error && <div className="table-pagination">
            <span>Trang {page + 1}</span>
            <div><button className="btn btn-secondary btn-sm" disabled={loading || !page} onClick={() => setPage(p => p - 1)}>Trước</button>
                {' '}<button className="btn btn-secondary btn-sm" disabled={loading || rows.length < 50} onClick={() => setPage(p => p + 1)}>Sau</button></div>
        </div>}
        {detail && <CorrectionDetail item={detail} onDismiss={() => setDetail(null)} />}
    </div>
}
