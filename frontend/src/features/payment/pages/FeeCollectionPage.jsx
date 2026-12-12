import { FeeSticker, NatureBadge } from '../components/FeeVisuals'
import { Link, useSearchParams } from 'react-router-dom'
import { PaymentTabs } from '../components/DashboardUI'
import PaymentIcon from '../components/PaymentIcon'
import { readableLabel } from '../utils/labels'
import { useMemo, useRef, useState } from 'react'
import { paymentApi } from '../api/paymentApi'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import { formatCurrency, formatDate } from '../utils/formatters'
import { cents, sumMoney } from '../utils/money'
import { readPendingPayment, storePendingPayment, matchesReceipt } from '../utils/pendingPayment'
import { feeCollectionPath } from '../paymentPaths'
import { canCollect, MAX_RECEIPT_ITEMS, sameReceipt } from '../utils/collectionSelection'
import ModalDialog from '../../../components/ui/ModalDialog'
import { previousMonth } from '../../fees/feeUi'
import '../collection.css'
import CorrectionDialog from '../components/CorrectionDialog'
import { isAdminRole } from '../../account/utils/roles'

export default function FeeCollectionPage({ account }) {
    const [searchParams] = useSearchParams()
    const apartmentId = searchParams.get('apartmentId') || ''
    const targetIds = [...new Set(searchParams.getAll('apartmentFeeId')
        .filter(id => /^[1-9]\d*$/.test(id))
        .map(Number)
        .filter(Number.isSafeInteger))].slice(0, MAX_RECEIPT_ITEMS)
    return <FeeCollection key={`${apartmentId}:${targetIds.join(',')}`} account={account}
        initialApartmentId={apartmentId} targetIds={targetIds} />
}

function collectionBlockReason(fee) {
    if (!fee) return 'Không tìm thấy khoản thu cho căn hộ này.'
    if (fee.feeCode === 'DONATION' && fee.paymentStatus !== 'PAID') return 'Quỹ này được ghi nhận tại màn Thu quỹ.'
    if (['SERVICE','MANAGEMENT','PARKING','ELECTRICITY','WATER','INTERNET','OTHER'].includes(fee.feeCode) && /^\d{4}-(0[1-9]|1[0-2])$/.test(fee.feePeriod || '') && fee.feePeriod > previousMonth()) return 'Chưa đến kỳ mở khoản thu'
    if (fee.paymentStatus === 'PAID') return 'Khoản này đã thanh toán.'
    if (fee.paymentStatus === 'PARTIAL') return 'Khoản này đã thanh toán một phần. Hệ thống chưa hỗ trợ thu số tiền còn lại.'
    if (fee.requirement === 'UNCLASSIFIED') return 'Danh mục của khoản này chưa được hỗ trợ trong luồng thanh toán.'
    if (fee.amountDue == null) return 'Cần nhập số tiền trong chi tiết khoản thu trước khi lập phiếu.'
    return 'Khoản thu phải có số tiền lớn hơn 0 để lập phiếu.'
}

function FeeCollection({ account, initialApartmentId, targetIds }) {
    const isTargeted = targetIds.length > 0
    const catalog = useRemote(workspaceApi.options)
    const [filters, setFilters] = useState(() => ({ apartmentId: initialApartmentId, group: '', feeId: '', period: '' }))
    const query = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([,value]) => value)), [filters])
    const records = useRemote(workspaceApi.obligations, query)
    const [status, setStatus] = useState('')
    const [search, setSearch] = useState('')
    const [detail, setDetail] = useState(null)
    const [correction, setCorrection] = useState(null)
    const [nature, setNature] = useState('')
    const [sort, setSort] = useState('dueDate')
    const [page, setPage] = useState(0)
    const [selected, setSelected] = useState(targetIds)
    const [amounts, setAmounts] = useState({})
    const [method, setMethod] = useState('CASH')
    const effectiveCollector = account?.id ? String(account.id) : ''
    const collectorLabel = account?.fullName || account?.username || effectiveCollector
    const [submitting, setSubmitting] = useState(false)
    const [pending, setPending] = useState(readPendingPayment)
    const [pendingStatus, setPendingStatus] = useState('')
    const lock = useRef(false)
    const [message, setMessage] = useState({})
    const [confirming, setConfirming] = useState(false)
    const allFees = records.data ?? []
    const fees = isTargeted ? allFees.filter(fee => targetIds.includes(fee.apartmentFeeId)) : allFees
    const targetFee = fees[0]
    const firstTarget = isTargeted ? fees.find(canCollect) : null
    const eligibleTargets = isTargeted ? fees.filter(fee => canCollect(fee) && sameReceipt(fee, firstTarget)) : []
    let targetMessage = ''
    if (isTargeted && !records.loading && !records.error && !message.success) {
        if (targetIds.length === 1 && !eligibleTargets.length) targetMessage = collectionBlockReason(targetFee)
        if (targetIds.length > 1 && eligibleTargets.length < targetIds.length) {
            targetMessage = `${targetIds.length - eligibleTargets.length} khoản không còn đủ điều kiện hoặc không thể thu trên cùng một phiếu.`
        }
    }
    const normalize = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
    const visible = fees.filter(fee => (!status || fee.paymentStatus === status) && (!nature || fee.requirement === nature) && normalize(`${fee.apartmentNumber} ${fee.feeName} ${fee.feePeriod}`).includes(normalize(search))).sort((a,b) => {
        const rank = row => row.paymentStatus === 'UNPAID' ? 0 : row.paymentStatus === 'PAID' ? 2 : 1
        const priority = rank(a) - rank(b)
        if (priority) return priority
        return sort === 'amount' ? Number(b.amountDue)-Number(a.amountDue) : String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''),'vi')
    })
    const pageIndex = Math.min(page, Math.max(0,Math.ceil(visible.length/10)-1))
    const pageRows = visible.slice(pageIndex*10,pageIndex*10+10)
    const requiredRows = visible.filter(row=>row.requirement === 'MANDATORY')
    const chosen = (isTargeted ? eligibleTargets : fees).filter(fee => selected.includes(fee.apartmentFeeId))
    const selectedApartment = chosen[0]?.apartmentId
    const voluntary = chosen[0]?.requirement === 'VOLUNTARY'
    const disabled = submitting || !!pending
    const total = sumMoney(chosen.map(fee => voluntary ? amounts[fee.apartmentFeeId] ?? '' : fee.amountDue))
    const update = (key, value) => {
        setFilters(previous => ({ ...previous, [key]: value, ...(key === 'group' ? { feeId: '' } : {}) }))
        setSelected([]); setConfirming(false); setMessage({}); setPage(0)
    }
    const setStoredPending = value => { setPending(value); storePendingPayment(value) }
    const toggle = fee => {
        if (disabled || records.loading || !canCollect(fee)) return
        if (!sameReceipt(fee, isTargeted ? firstTarget : chosen[0])) return
        setConfirming(false)
        setSelected(previous => previous.includes(fee.apartmentFeeId) ? previous.filter(id => id !== fee.apartmentFeeId) : [...previous, fee.apartmentFeeId])
    }
    const execute = async (snapshot, retry = false) => {
        if (lock.current) return
        if (Number(snapshot.payload.receivedBy) !== Number(account?.id)) {
            setMessage({ error: 'Phiếu đang chờ thuộc tài khoản khác. Hãy đăng nhập đúng tài khoản để gửi lại.' }); return
        }
        lock.current = true; setSubmitting(true); setMessage({}); setStoredPending(snapshot)
        try {
            const payload = { ...snapshot.payload }
            delete payload.receivedBy // identity lives in the authenticated session, not the HTTP body
            const receipt = snapshot.voluntary ? await workspaceApi.contribute(payload) : await paymentApi.confirmPayment(payload)
            setStoredPending(null); setPendingStatus('')
            setMessage({ success: `Đã ghi nhận phiếu thu #${receipt.paymentId} · ${formatCurrency(receipt.totalAmount)}.` })
            setSelected([]); setAmounts({}); setConfirming(false); records.reload(); window.dispatchEvent(new Event('payment-recorded'))
        } catch (error) {
            if (!retry && error.status >= 400 && error.status < 500 && error.status !== 408) setStoredPending(null)
            else setMessage({ error: 'Chưa xác định được kết quả ghi nhận. Đừng thu lại tiền; hãy kiểm tra phiếu đang chờ đối chiếu bên dưới.' })
            if (!retry && error.status >= 400 && error.status < 500 && error.status !== 408) setMessage({ error: error.message })
            setConfirming(false)
        } finally { lock.current = false; setSubmitting(false) }
    }
    const submit = async event => {
        event.preventDefault()
        if (disabled || records.loading || records.refreshing || records.error || !chosen.length) return
        if (chosen.some(fee => !canCollect(fee) || !sameReceipt(fee, chosen[0]))) { setMessage({ error: 'Có khoản đã thay đổi. Hãy làm mới danh sách rồi chọn lại.' }); return }
        if (!effectiveCollector) { setMessage({ error: 'Vui lòng chọn người thu.' }); return }
        if (voluntary && chosen.some(fee => !(cents(amounts[fee.apartmentFeeId]) > 0))) { setMessage({ error: 'Nhập số tiền thực đóng lớn hơn 0, tối đa hai chữ số thập phân cho từng khoản. Không lập phiếu nếu hộ không tham gia.' }); return }
        if (chosen.length > MAX_RECEIPT_ITEMS || total <= 0 || total > 9999999999.99) { setMessage({ error: 'Mỗi phiếu tối đa 100 khoản; tổng tiền phải lớn hơn 0 và không vượt 9.999.999.999,99 đồng.' }); return }
        if (!confirming) { setConfirming(true); return }
        const common = { apartmentId: selectedApartment, paymentMethod: method, receivedBy: Number(effectiveCollector) }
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
                setStoredPending(null); setPendingStatus(''); setSelected([]); records.reload(); window.dispatchEvent(new Event('payment-recorded'))
            } else setPendingStatus(result.status === 'NOT_FOUND' ? 'NOT_FOUND' : 'NEEDS_REVIEW')
        } catch (error) { setMessage({ error: error.message }) }
        finally { lock.current = false; setSubmitting(false) }
    }
    return <div className="page-container">
        <div className="page-header"><div><div className="page-eyebrow">QUẢN LÝ THANH TOÁN</div><h2>Quản lý phí</h2><p className="muted-text">Theo dõi khoản thu theo căn hộ, kỳ thu và danh mục phí. Chọn khoản để ghi nhận thanh toán.</p></div><button className="btn btn-secondary" disabled={submitting || records.loading} onClick={() => { setSelected([]); records.reload(); catalog.reload() }}>Làm mới</button></div>
        <PaymentTabs />
        <Feedback error={message.error || catalog.error || records.error} success={message.success} retry={() => { catalog.reload(); records.reload() }} />
        {pending && <div className="pending-payment" role="alert"><strong>Phiếu đang chờ đối chiếu</strong><p>Kết quả ghi nhận chưa được xác nhận. Hệ thống tạm khóa lập phiếu mới để tránh thu lại tiền.</p><button className="btn btn-primary" disabled={submitting} onClick={reconcile}>Kiểm tra kết quả</button>
            {pendingStatus === 'NOT_FOUND' && <><p>Chưa tìm thấy giao dịch tại thời điểm kiểm tra. Có thể kiểm tra lại hoặc gửi lại đúng phiếu này; hệ thống kiểm tra khoản đã đóng trước khi ghi nhận.</p><button className="btn btn-secondary" disabled={submitting} onClick={() => execute(pending, true)}>Gửi lại đúng phiếu này</button></>}
            {pendingStatus === 'NEEDS_REVIEW' && <><p>Có dữ liệu thanh toán khác với phiếu đang chờ. Hãy kiểm tra lịch sử và đối soát trước khi tiếp tục; không tự động thu lại.</p><a className="btn btn-secondary" href="/payments/history">Xem lịch sử</a> <button className="btn btn-secondary" disabled={submitting} onClick={() => { setStoredPending(null); setSelected([]); setPendingStatus(''); records.reload(); setMessage({ success: 'Đã đóng theo dõi sau đối chiếu. Các giao dịch đã lưu không bị thay đổi.' }) }}>Đã đối chiếu, đóng theo dõi</button></>}
        </div>}
        {isTargeted ? (
            <section className="surface">
                <div className="surface-heading">
                    <div>
                        <h3>{targetIds.length === 1 ? `Khoản thu #${targetIds[0]}` : `${targetIds.length} khoản cần thu`}</h3>
                        {targetMessage && <p role="status">{targetMessage}</p>}
                    </div>
                    <Link className="btn btn-secondary btn-sm" to={feeCollectionPath({ apartmentId: initialApartmentId })}>
                        {initialApartmentId ? 'Xem các khoản của căn hộ' : 'Xem tất cả khoản thu'}
                    </Link>
                </div>
            </section>
        ) : <section className="surface fee-filter-surface"><div className="primary-fee-filters"><label className="workspace-field primary-search-field"><span>Tìm kiếm</span><span className="search-control"><PaymentIcon name="search"/><input aria-label="Tìm khoản thu" disabled={disabled} value={search} placeholder="Tìm căn hộ, khoản phí, kỳ thu…" onChange={e=>{setSearch(e.target.value);setPage(0);setSelected([]);setConfirming(false)}}/></span></label>
            <SelectField label="Căn hộ" showSearch={false} value={filters.apartmentId} onChange={value => update('apartmentId', value)} options={catalog.data?.apartments} disabled={disabled}/>
            <SelectField label="Kỳ thu" value={filters.period} onChange={value => update('period', value)} options={catalog.data?.periods} disabled={disabled}/>
            <SelectField label="Trạng thái" value={status} onChange={value=>{setStatus(value);setSelected([]);setConfirming(false);setPage(0)}} options={[{id:'UNPAID',label:'Chưa ghi nhận'},{id:'PAID',label:'Đã ghi nhận'}]} disabled={disabled}/>
        </div><details className="advanced-filters"><summary>Bộ lọc mở rộng{(filters.group||filters.feeId||nature||sort!=='dueDate')&&<span className="filter-active-dot">Đang áp dụng</span>}</summary><div className="workspace-filters">
            <SelectField label="Loại phí" value={filters.group} onChange={value=>update('group',value)} options={catalog.data?.groups} disabled={disabled}/>
            <SelectField label="Khoản thu" showSearch={false} value={filters.feeId} onChange={value=>update('feeId',value)} options={catalog.data?.fees?.filter(f=>!filters.group||f.group===filters.group)} disabled={disabled}/>
            <label className="workspace-field"><span>Phân loại</span><select aria-label="Phân loại khoản phí" disabled={disabled} value={nature} onChange={e=>{setNature(e.target.value);setPage(0);setSelected([]);setConfirming(false)}}><option value="">Mọi phân loại</option><option value="MANDATORY">Bắt buộc</option><option value="VOLUNTARY">Tự nguyện</option><option value="UNCLASSIFIED">Chưa phân loại</option></select></label>
            <label className="workspace-field"><span>Sắp xếp</span><select aria-label="Sắp xếp khoản phí" disabled={disabled} value={sort} onChange={e=>{setSort(e.target.value);setPage(0)}}><option value="dueDate">Hạn đóng tăng dần</option><option value="apartmentNumber">Theo căn hộ</option><option value="amount">Số tiền giảm dần</option></select></label>
        </div></details><div className="fee-summary"><strong>{records.loading?'Đang tải…':records.error?'—':`${visible.length} khoản`}</strong><span>Còn phải thu bắt buộc <b>{records.loading||records.error?'—':formatCurrency(sumMoney(requiredRows.map(r=>r.outstandingAmount)))}</b></span><span className="summary-hint">Ưu tiên chưa thanh toán · theo bộ lọc</span></div></section>}
        {chosen.length>0&&<div className="selected-toolbar"><strong>Đã chọn {chosen.length} khoản · {formatCurrency(total)}</strong><a className="btn btn-soft btn-sm" href="#checkout-ui">Xem phiếu thu →</a></div>}
        <div className={`collection-grid workspace-collection ${chosen.length ? 'has-selection' : 'no-selection'}`}><section className="table-card"><div className="section-heading"><h3>Danh sách khoản thu</h3><span className="count-pill">{visible.length} khoản</span></div>
            {records.loading ? <div className="state-box">Đang tải khoản phí…</div> : records.error ? <div className="state-box">Không thể tải dữ liệu.</div> : !visible.length ? <div className="state-box">Không có khoản thu phù hợp.</div> : <div className="table-responsive"><table className="data-table"><thead><tr><th>Chọn</th><th>Căn hộ</th><th>Khoản thu</th><th>Kỳ / Đợt thu</th><th className="text-right">Cần thu</th><th>Trạng thái / Hạn đóng</th><th>Thao tác</th></tr></thead><tbody>{pageRows.map(fee => {
                const paid = fee.paymentStatus === 'PAID', optional = fee.requirement === 'VOLUNTARY'
                const checked = chosen.includes(fee)
                return <tr key={fee.apartmentFeeId} className={checked ? 'row-selected' : ''}>
                    <td><input aria-label={`Chọn ${readableLabel(fee.feeName)} căn ${readableLabel(fee.apartmentNumber)}`} type="checkbox" checked={checked} disabled={!canCollect(fee) || disabled || !sameReceipt(fee, isTargeted ? firstTarget : chosen[0])} onChange={() => toggle(fee)} /></td>
                    <td><div className="identity"><span className="fee-icon tone-purple"><PaymentIcon name="building" size={18}/></span><strong>{readableLabel(fee.apartmentNumber)}</strong></div></td><td><div className="fee-label"><FeeSticker group={fee.feeGroup} name={fee.feeName}/><div><div className="fee-name">{readableLabel(fee.feeName)}</div><NatureBadge requirement={fee.requirement}/></div></div></td>
                    <td>{fee.feePeriod}</td><td className="text-right">{optional ? 'Tùy tâm' : fee.requirement==='UNCLASSIFIED'?'—':fee.amountDue == null ? 'Chờ nhập số tiền' : formatCurrency(fee.outstandingAmount)}</td><td><span className={`badge ${paid?'badge-paid':'badge-unpaid'}`}>{paid?(fee.amountDue != null && Number(fee.amountDue) === 0 && !fee.paymentId ? 'Đã hoàn thành (0 đ)' : 'Đã ghi nhận'):optional?'Chưa đóng góp':'Chưa đóng'}</span><div className={fee.overdue?'overdue-text':'muted-text'}>{optional?'Theo đợt':fee.overdue?`Quá hạn ${fee.overdueDays} ngày`:formatDate(fee.dueDate)}</div></td><td>{fee.feeCode === 'DONATION' && !paid ? <Link className="btn btn-secondary btn-sm" to={`/payments/funds?feeId=${fee.feeId}`}>Thu quỹ</Link> : <button className="icon-btn" type="button" aria-haspopup="dialog" aria-label={`Xem khoản ${fee.apartmentFeeId}`} onClick={()=>setDetail(fee)}><PaymentIcon name="eye" size={18}/></button>}</td>
                </tr>
            })}</tbody></table></div>}
        <div className="table-pagination"><span>{visible.length?`${pageIndex*10+1}–${Math.min((pageIndex+1)*10,visible.length)}`:'0'} / {records.error?'—':visible.length} khoản</span><div><button className="btn btn-secondary btn-sm" disabled={!pageIndex} onClick={()=>setPage(pageIndex-1)}>Trước</button> <button className="btn btn-secondary btn-sm" disabled={(pageIndex+1)*10>=visible.length} onClick={()=>setPage(pageIndex+1)}>Sau</button></div></div>
        </section>
            {chosen.length > 0 && <aside className="checkout-card" id="checkout-ui" tabIndex={-1}>
                <header className="checkout-heading">
                    <h3>{voluntary ? 'Ghi nhận đóng góp' : 'Phiếu thu'}</h3>
                    <p>Căn hộ {readableLabel(chosen[0].apartmentNumber)} · {chosen.length} khoản</p>
                </header>
                <form className="checkout-form" onSubmit={submit}>
                    <div className="checkout-content" tabIndex={0} role="region" aria-label="Nội dung phiếu thu">
                        <div className="checkout-options">
                            <label className="workspace-field"><span>Người thu (tài khoản đăng nhập)</span><input readOnly value={collectorLabel} /></label>
                            <SelectField label="Phương thức" value={method} onChange={value => { setMethod(value); setConfirming(false) }} options={[{ id: 'CASH', label: 'Tiền mặt' }, { id: 'BANK_TRANSFER', label: 'Chuyển khoản' }]} all={null} disabled={disabled} />
                        </div>
                        <div className="selected-fee-list">{chosen.map(fee => (
                            <div className="contribution-line" key={fee.apartmentFeeId}>
                                <span>{readableLabel(fee.feeName)} <small className="muted-text">· {fee.feePeriod}</small></span>
                                {voluntary ? (
                                    <label className="workspace-field">
                                        <span>Số tiền thực đóng (đồng)</span>
                                        <input aria-label={`Số tiền ${readableLabel(fee.feeName)}`} type="number" min="0.01" max="9999999999.99" step="0.01" required value={amounts[fee.apartmentFeeId] ?? ''} disabled={disabled} onChange={event => { setAmounts(old => ({ ...old, [fee.apartmentFeeId]: event.target.value })); setConfirming(false) }} />
                                    </label>
                                ) : <strong>{formatCurrency(fee.amountDue)}</strong>}
                            </div>
                        ))}</div>
                    </div>
                    <footer className="checkout-footer">
                        <div className="total-row"><span>Tổng thanh toán</span><strong className="total-highlight">{formatCurrency(total)}</strong></div>
                        {confirming && <p className="checkout-confirmation" role="status">Xác nhận đã nhận {formatCurrency(total)} cho căn hộ {readableLabel(chosen[0].apartmentNumber)}?</p>}
                        <div className="checkout-actions">
                            <button type="button" className="btn btn-secondary btn-sm" disabled={disabled} onClick={() => { setSelected([]); setConfirming(false) }}>Bỏ chọn</button>
                            <button type="submit" className="btn btn-primary btn-sm" disabled={disabled || records.loading || records.refreshing || !!records.error || !effectiveCollector}>
                                {submitting ? 'Đang ghi nhận…' : confirming ? 'Xác nhận đã nhận tiền' : 'Kiểm tra phiếu thu'}
                            </button>
                        </div>
                    </footer>
                </form>
            </aside>}
        </div>
        {correction && <CorrectionDialog kind="payment" id={correction.paymentId} amount={correction.receiptTotal} onClose={()=>setCorrection(null)} onDone={()=>{setCorrection(null);setSelected([]);records.reload()}}/>}
        {detail && <ModalDialog title={readableLabel(detail.feeName)} onDismiss={() => setDetail(null)}>
            <p className="collection-detail-caption">Căn {readableLabel(detail.apartmentNumber)} · Khoản thu #{detail.apartmentFeeId}</p>
            <div className="detail-fields">
                <p><span>Kỳ / Đợt thu</span><strong>{detail.feePeriod}</strong></p>
                <p><span>Phân loại</span><NatureBadge requirement={detail.requirement}/></p>
                <p><span>Phải đóng</span><strong>{detail.requirement === 'VOLUNTARY' ? 'Tùy tâm' : formatCurrency(detail.amountDue)}</strong></p>
                <p><span>Đã nhận</span><strong>{formatCurrency(detail.collectedAmount)}</strong></p>
                <p><span>Còn thiếu</span><strong>{detail.requirement === 'MANDATORY' ? formatCurrency(detail.outstandingAmount) : '—'}</strong></p>
                <p><span>Hạn đóng</span><strong>{detail.requirement === 'VOLUNTARY' ? 'Theo đợt' : formatDate(detail.dueDate)}</strong></p>
                <p><span>Trạng thái</span><strong>{detail.paymentStatus === 'PAID' ? 'Đã ghi nhận' : detail.paymentStatus === 'PARTIAL' ? 'Thanh toán một phần' : 'Chưa ghi nhận'}</strong></p>
            </div>
            {detail.paymentStatus === 'PAID' && detail.paymentId && isAdminRole(account?.role) && <button type="button" className="btn btn-secondary" onClick={()=>{setCorrection(detail);setDetail(null)}}>Hủy phiếu thu #{detail.paymentId}</button>}
            {detail.paymentStatus === 'PAID' && !detail.paymentId && Number(detail.amountDue) === 0 && <p>Không phát sinh tiền phải thu. Không có phiếu cần hoàn tiền.</p>}
        </ModalDialog>}
    </div>
}
