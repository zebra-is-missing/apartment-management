import { readableLabel } from '../utils/labels'
import { useMemo, useRef, useState } from 'react'
import { paymentApi } from '../api/paymentApi'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import { formatCurrency, formatDate } from '../utils/formatters'
import { cents, sumMoney } from '../utils/money'
import { readPendingPayment, storePendingPayment, matchesReceipt } from '../utils/pendingPayment'

export default function FeeCollectionPage() {
    const catalog = useRemote(workspaceApi.options)
    const [filters, setFilters] = useState({ apartmentId: '', group: '', feeId: '', period: '' })
    const query = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([,value]) => value)), [filters])
    const records = useRemote(workspaceApi.obligations, query)
    const [status, setStatus] = useState('')
    const [selected, setSelected] = useState([])
    const [amounts, setAmounts] = useState({})
    const [collector, setCollector] = useState('')
    const [method, setMethod] = useState('CASH')
    const [submitting, setSubmitting] = useState(false)
    const [pending, setPending] = useState(readPendingPayment)
    const [pendingStatus, setPendingStatus] = useState('')
    const lock = useRef(false)
    const [message, setMessage] = useState({})
    const [confirming, setConfirming] = useState(false)
    const fees = records.data ?? []
    const visible = fees.filter(fee => !status || fee.paymentStatus === status)
    const chosen = fees.filter(fee => selected.includes(fee.apartmentFeeId))
    const selectedApartment = chosen[0]?.apartmentId
    const voluntary = chosen[0]?.requirement === 'VOLUNTARY'
    const disabled = submitting || !!pending
    const total = sumMoney(chosen.map(fee => voluntary ? amounts[fee.apartmentFeeId] ?? '' : fee.amountDue))
    const update = (key, value) => {
        setFilters(previous => ({ ...previous, [key]: value, ...(key === 'group' ? { feeId: '' } : {}) }))
        setSelected([]); setConfirming(false); setMessage({})
    }
    const setStoredPending = value => { setPending(value); storePendingPayment(value) }
    const toggle = fee => {
        if (disabled || records.loading || fee.paymentStatus !== 'UNPAID' || fee.requirement === 'UNCLASSIFIED') return
        if (selectedApartment && (fee.apartmentId !== selectedApartment || (fee.requirement === 'VOLUNTARY') !== voluntary)) return
        setConfirming(false)
        setSelected(previous => previous.includes(fee.apartmentFeeId) ? previous.filter(id => id !== fee.apartmentFeeId) : [...previous, fee.apartmentFeeId])
    }
    const execute = async (snapshot, retry = false) => {
        if (lock.current) return
        lock.current = true; setSubmitting(true); setMessage({}); setStoredPending(snapshot)
        try {
            const receipt = snapshot.voluntary ? await workspaceApi.contribute(snapshot.payload) : await paymentApi.confirmPayment(snapshot.payload)
            setStoredPending(null); setPendingStatus('')
            setMessage({ success: `Đã ghi nhận phiếu thu #${receipt.paymentId} · ${formatCurrency(receipt.totalAmount)}.` })
            setSelected([]); setAmounts({}); setConfirming(false); records.reload()
        } catch (error) {
            if (!retry && error.status >= 400 && error.status < 500 && error.status !== 408) setStoredPending(null)
            else setMessage({ error: 'Chưa xác định được kết quả ghi nhận. Đừng thu lại tiền; hãy kiểm tra phiếu đang chờ đối chiếu bên dưới.' })
            if (!retry && error.status >= 400 && error.status < 500 && error.status !== 408) setMessage({ error: error.message })
            setConfirming(false)
        } finally { lock.current = false; setSubmitting(false) }
    }
    const submit = async event => {
        event.preventDefault()
        if (disabled || records.loading || !chosen.length) return
        if (!collector) { setMessage({ error: 'Vui lòng chọn người thu.' }); return }
        if (voluntary && chosen.some(fee => !(cents(amounts[fee.apartmentFeeId]) > 0))) { setMessage({ error: 'Nhập số tiền thực đóng lớn hơn 0, tối đa hai chữ số thập phân cho từng khoản. Không lập phiếu nếu hộ không tham gia.' }); return }
        if (chosen.length > 100 || total <= 0 || total > 9999999999.99) { setMessage({ error: 'Mỗi phiếu tối đa 100 khoản; tổng tiền phải lớn hơn 0 và không vượt 9.999.999.999,99 đồng.' }); return }
        if (!confirming) { setConfirming(true); return }
        const common = { apartmentId: selectedApartment, paymentMethod: method, receivedBy: Number(collector) }
        const snapshot = { ids: chosen.map(fee => fee.apartmentFeeId), amounts: Object.fromEntries(chosen.map(fee => [fee.apartmentFeeId, cents(voluntary ? amounts[fee.apartmentFeeId] : fee.amountDue)])), voluntary, payload: voluntary ? { ...common, items: chosen.map(fee => ({ apartmentFeeId: fee.apartmentFeeId, amount: Number(amounts[fee.apartmentFeeId]) })) } : { ...common, apartmentFeeIds: chosen.map(fee => fee.apartmentFeeId) } }
        await execute(snapshot)
    }
    const reconcile = async () => {
        if (!pending || lock.current) return
        lock.current = true; setSubmitting(true)
        try {
            const result = await workspaceApi.reconcile(pending.ids)
            if (result.status === 'RECORDED' && matchesReceipt(pending, result.receipt)) {
                setMessage({ success: `Đã đối chiếu: phiếu thu #${result.receipt.paymentId} đã lưu thành công.` })
                setStoredPending(null); setPendingStatus(''); setSelected([]); records.reload()
            } else setPendingStatus(result.status === 'NOT_FOUND' ? 'NOT_FOUND' : 'NEEDS_REVIEW')
        } catch (error) { setMessage({ error: error.message }) }
        finally { lock.current = false; setSubmitting(false) }
    }
    return <div className="page-container">
        <div className="page-header"><div><div className="page-eyebrow">QUẢN LÝ THANH TOÁN</div><h2>Thu phí căn hộ</h2><p className="muted-text">Thu phí bắt buộc và ghi nhận các khoản đóng góp tự nguyện.</p></div><button className="btn btn-secondary" disabled={submitting || records.loading} onClick={() => { setSelected([]); records.reload(); catalog.reload() }}>Làm mới</button></div>
        <Feedback error={message.error || catalog.error || records.error} success={message.success} retry={() => { catalog.reload(); records.reload() }} />
        {pending && <div className="pending-payment" role="alert"><strong>Phiếu đang chờ đối chiếu</strong><p>Kết quả ghi nhận chưa được xác nhận. Hệ thống tạm khóa lập phiếu mới để tránh thu lại tiền.</p><button className="btn btn-primary" disabled={submitting} onClick={reconcile}>Kiểm tra kết quả</button>
            {pendingStatus === 'NOT_FOUND' && <><p>Chưa tìm thấy giao dịch tại thời điểm kiểm tra. Có thể kiểm tra lại hoặc gửi lại đúng phiếu này; hệ thống kiểm tra khoản đã đóng trước khi ghi nhận.</p><button className="btn btn-secondary" disabled={submitting} onClick={() => execute(pending, true)}>Gửi lại đúng phiếu này</button></>}
            {pendingStatus === 'NEEDS_REVIEW' && <><p>Có dữ liệu thanh toán khác với phiếu đang chờ. Hãy kiểm tra lịch sử và đối soát trước khi tiếp tục; không tự động thu lại.</p><a className="btn btn-secondary" href="/payments/history">Xem lịch sử</a> <button className="btn btn-secondary" disabled={submitting} onClick={() => { setStoredPending(null); setSelected([]); setPendingStatus(''); records.reload(); setMessage({ success: 'Đã đóng theo dõi sau đối chiếu. Các giao dịch đã lưu không bị thay đổi.' }) }}>Đã đối chiếu, đóng theo dõi</button></>}
        </div>}
        <div className="workspace-filters">
            <SelectField label="Căn hộ" value={filters.apartmentId} onChange={value => update('apartmentId', value)} options={catalog.data?.apartments} disabled={disabled} />
            <SelectField label="Loại phí" value={filters.group} onChange={value => update('group', value)} options={catalog.data?.groups} disabled={disabled} />
            <SelectField label="Khoản thu" value={filters.feeId} onChange={value => update('feeId', value)} options={catalog.data?.fees?.filter(f => !filters.group || f.group === filters.group)} disabled={disabled} />
            <SelectField label="Kỳ thu" value={filters.period} onChange={value => update('period', value)} options={catalog.data?.periods} disabled={disabled} />
            <SelectField label="Trạng thái" value={status} onChange={value => { setStatus(value); setSelected([]); setConfirming(false) }} options={[{ id: 'UNPAID', label: 'Chưa ghi nhận' }, { id: 'PAID', label: 'Đã ghi nhận' }]} disabled={disabled} />
        </div>
        <div className="report-note">Dịch vụ và quản lý: bắt buộc hàng tháng. Các quỹ đóng góp: tự nguyện theo đợt, không tính công nợ hoặc quá hạn. Phí gửi xe và các khoản thu hộ chỉ thu theo khoản đã lập.</div>
        <div className="collection-grid workspace-collection"><section className="table-card"><div className="section-heading"><h3>Danh sách khoản thu</h3><span className="count-pill">{visible.length} khoản</span></div>
            {records.loading ? <div className="state-box">Đang tải khoản phí…</div> : records.error ? <div className="state-box">Không thể tải dữ liệu.</div> : !visible.length ? <div className="state-box">Không có khoản thu phù hợp.</div> : <div className="table-responsive"><table className="data-table"><thead><tr><th>Chọn</th><th>Căn hộ / Khoản thu</th><th>Kỳ / Đợt thu</th><th>Hạn đóng</th><th className="text-right">Phải đóng</th><th className="text-right">Thực thu</th><th className="text-right">Còn thiếu</th></tr></thead><tbody>{visible.map(fee => {
                const paid = fee.paymentStatus === 'PAID', optional = fee.requirement === 'VOLUNTARY'
                return <tr key={fee.apartmentFeeId} className={selected.includes(fee.apartmentFeeId) ? 'row-selected' : ''}>
                    <td><input aria-label={`Chọn ${readableLabel(fee.feeName)} căn ${readableLabel(fee.apartmentNumber)}`} type="checkbox" checked={selected.includes(fee.apartmentFeeId)} disabled={paid || disabled || fee.requirement === 'UNCLASSIFIED' || (!!selectedApartment && (selectedApartment !== fee.apartmentId || optional !== voluntary))} onChange={() => toggle(fee)} /></td>
                    <td><strong>{readableLabel(fee.apartmentNumber)}</strong><div className="muted-text">{readableLabel(fee.feeName)}</div><span className={`badge ${optional ? 'badge-voluntary' : 'badge-required'}`}>{optional ? 'Tự nguyện' : fee.requirement === 'MANDATORY' ? 'Bắt buộc' : 'Chưa phân loại'}</span> <span className={`badge ${paid ? 'badge-paid' : 'badge-unpaid'}`}>{paid ? 'Đã ghi nhận' : optional ? 'Chưa ghi nhận đóng góp' : 'Chưa đóng'}</span>{fee.overdue && <div className="overdue-text">Quá hạn {fee.overdueDays} ngày</div>}</td>
                    <td>{fee.feePeriod}</td><td>{optional ? 'Theo đợt' : formatDate(fee.dueDate)}</td><td className="text-right">{optional ? 'Tùy tâm' : formatCurrency(fee.amountDue)}</td><td className="text-right text-green">{formatCurrency(fee.collectedAmount)}</td><td className="text-right">{optional || fee.requirement === 'UNCLASSIFIED' ? '—' : formatCurrency(fee.outstandingAmount)}</td>
                </tr>
            })}</tbody></table></div>}
        </section><aside className="checkout-card"><div className="page-eyebrow">PHIẾU THU</div><h3>{voluntary ? 'Ghi nhận đóng góp' : 'Ghi nhận thanh toán'}</h3>
            {!chosen.length ? <div className="empty-checkout">Chọn các khoản cùng căn hộ và cùng tính chất để lập phiếu. Phí bắt buộc và đóng góp tự nguyện được ghi riêng.</div> : <form className="checkout-form" onSubmit={submit}>
                <div className="info-box"><strong>Căn hộ {readableLabel(chosen[0].apartmentNumber)}</strong><div>{chosen.length} khoản {voluntary ? 'tự nguyện' : 'bắt buộc'}</div></div>
                <div className="selected-fee-list">{chosen.map(fee => <div className="contribution-line" key={fee.apartmentFeeId}><span>{readableLabel(fee.feeName)}<small className="muted-text"> · {fee.feePeriod}</small></span>{voluntary ? <label className="workspace-field"><span>Số tiền thực đóng (đồng)</span><input aria-label={`Số tiền ${readableLabel(fee.feeName)}`} type="number" min="0.01" max="9999999999.99" step="0.01" required value={amounts[fee.apartmentFeeId] ?? ''} disabled={disabled} onChange={event => { setAmounts(old => ({ ...old, [fee.apartmentFeeId]: event.target.value })); setConfirming(false) }} /></label> : <strong>{formatCurrency(fee.amountDue)}</strong>}</div>)}</div>
                <div className="total-row"><span>Tổng thanh toán</span><strong className="total-highlight">{formatCurrency(total)}</strong></div>
                <SelectField label="Người thu" value={collector} onChange={value => { setCollector(value); setConfirming(false) }} options={catalog.data?.collectors} all="Chọn người thu" disabled={disabled} />
                <SelectField label="Phương thức" value={method} onChange={value => { setMethod(value); setConfirming(false) }} options={[{ id: 'CASH', label: 'Tiền mặt' }, { id: 'BANK_TRANSFER', label: 'Chuyển khoản' }]} all={null} disabled={disabled} />
                {confirming && <div className="info-box" role="status">Xác nhận đã nhận {formatCurrency(total)} cho căn hộ {readableLabel(chosen[0].apartmentNumber)}?</div>}
                <button type="submit" className="btn btn-primary btn-block" disabled={disabled || records.loading || !collector}>{submitting ? 'Đang ghi nhận…' : confirming ? 'Xác nhận đã nhận tiền' : 'Kiểm tra phiếu thu'}</button><button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => { setSelected([]); setConfirming(false) }}>Bỏ chọn</button>
            </form>}
        </aside></div>
    </div>
}
