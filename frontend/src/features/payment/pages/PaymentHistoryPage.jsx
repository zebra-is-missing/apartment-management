import { FeeSticker, MethodBadge } from '../components/FeeVisuals'
import ReceiptPrint from '../components/ReceiptPrint'
import { downloadWorkbook } from '../utils/xlsx'
import { readableLabel } from '../utils/labels'
import { useRef, useState } from 'react'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import { formatCurrency, formatDateTime, getPaymentMethodLabel } from '../utils/formatters'
import ModalDialog from '../../../components/ui/ModalDialog'
import '../receipt.css'
import CorrectionDialog from '../components/CorrectionDialog'
import CorrectionHistory from '../components/CorrectionHistory'

export default function PaymentHistoryPage({ isAdmin = false }) {
    const catalog = useRemote(workspaceApi.options)
    const [filters, setFilters] = useState({ apartmentId: '', receivedBy: '', group: '', feeId: '', period: '' })
    const [page, setPage] = useState(0)
    const query = { ...Object.fromEntries(Object.entries(filters).filter(([,value]) => value)), page, size: 20 }
    const history = useRemote(workspaceApi.history, query)
    const [exporting, setExporting] = useState(false)
    const [exportError, setExportError] = useState('')
    const [correction, setCorrection] = useState(null)
    const [auditRevision, setAuditRevision] = useState(0)
    const [detail, setDetail] = useState(null)
    const [detailError, setDetailError] = useState('')
    const [detailLoading, setDetailLoading] = useState(false)
    const detailRequest = useRef(0)
    const close = () => { detailRequest.current += 1; setDetail(null); setDetailLoading(false); setDetailError('') }
    const update = (key, value) => { close(); setPage(0); setFilters(old => ({ ...old, [key]: value, ...(key === 'group' ? { feeId: '' } : {}) })) }
    const view = async id => {
        const request = ++detailRequest.current
        setDetailLoading(true); setDetailError(''); setDetail(null)
        try { const data = await workspaceApi.receipt(id); if (request === detailRequest.current) setDetail(data) }
        catch (error) { if (request === detailRequest.current) setDetailError(error.message) }
        finally { if (request === detailRequest.current) setDetailLoading(false) }
    }
    const exportHistory = async () => {
        setExporting(true); setExportError('')
        try {
            const rows = await workspaceApi.historyLines(Object.fromEntries(Object.entries(filters).filter(([, value]) => value)))
            downloadWorkbook('lich-su-thanh-toan.xlsx', { title: 'BLUEMOON · LỊCH SỬ THANH TOÁN', subtitle: `Theo bộ lọc hiện tại · ${rows.length} dòng chi tiết; mỗi dòng là một khoản thực thu`, columns: [
                { key: 'paymentId', label: 'Mã phiếu' }, { key: 'apartmentNumber', label: 'Căn hộ' }, { key: 'feeName', label: 'Khoản thu' }, { key: 'nature', label: 'Tính chất' }, { key: 'feePeriod', label: 'Kỳ / Đợt thu' }, { key: 'collectorName', label: 'Người thu' }, { key: 'paidAt', label: 'Ngày nhận tiền' }, { key: 'method', label: 'Phương thức' }, { key: 'amountPaid', label: 'Số tiền thực thu', type: 'money' },
            ], rows: rows.map(row => ({ ...row, apartmentNumber: readableLabel(row.apartmentNumber), feeName: readableLabel(row.feeName), collectorName: readableLabel(row.collectorName), paidAt: formatDateTime(row.paidAt), nature: row.requirement === 'VOLUNTARY' ? 'Tự nguyện' : row.requirement === 'MANDATORY' ? 'Bắt buộc' : 'Chưa phân loại', method: getPaymentMethodLabel(row.paymentMethod) })) })
        } catch (error) { setExportError(error.message) }
        finally { setExporting(false) }
    }
    const rows = history.data?.items ?? []
    return <div className="page-container payment-history">
        <div className="page-header"><div><div className="page-eyebrow">SỔ THU PHÍ</div><h2>Lịch sử thanh toán</h2><p className="muted-text">Tra cứu phiếu thu theo căn hộ, người thu, loại phí và kỳ thu.</p></div><div className="page-actions"><button className="btn btn-secondary" disabled={exporting || history.loading} onClick={exportHistory}>{exporting ? 'Đang xuất…' : 'Xuất Excel'}</button><button className="btn btn-secondary" disabled={history.loading} onClick={history.reload}>Làm mới</button></div></div>
        <Feedback error={exportError || catalog.error || history.error} retry={() => { catalog.reload(); history.reload() }} />
        <section className="surface history-filter-surface"><div className="workspace-filters primary-history-filters">
            <SelectField label="Căn hộ" value={filters.apartmentId} onChange={v=>update('apartmentId',v)} options={catalog.data?.apartments}/>
            <SelectField label="Kỳ thu" value={filters.period} onChange={v=>update('period',v)} options={catalog.data?.periods}/>
            <SelectField label="Loại phí" value={filters.group} onChange={v=>update('group',v)} options={catalog.data?.groups}/>
        </div><details className="advanced-filters"><summary>Bộ lọc mở rộng{(filters.receivedBy||filters.feeId)&&<span className="filter-active-dot">Đang áp dụng</span>}</summary><div className="workspace-filters"><SelectField label="Người thu" value={filters.receivedBy} onChange={v=>update('receivedBy',v)} options={catalog.data?.collectors}/><SelectField label="Khoản thu" value={filters.feeId} onChange={v=>update('feeId',v)} options={catalog.data?.fees?.filter(f=>!filters.group||f.group===filters.group)}/></div></details></section>
        <section className="table-card"><div className="section-heading"><h3>Phiếu thu đã ghi nhận</h3><span className="count-pill">{history.loading?'Đang tải…':history.error?'—':history.data?.total ?? 0} phiếu</span></div>
            {history.loading ? <div className="state-box">Đang tải lịch sử…</div> : history.error ? <div className="state-box">Không thể tải lịch sử thanh toán.</div> : !rows.length ? <div className="state-box">Chưa có giao dịch phù hợp với bộ lọc.</div> : <div className="table-responsive"><table className="data-table"><thead><tr><th>Phiếu thu</th><th>Căn hộ</th><th>Khoản thu / Kỳ thu</th><th className="text-right">Tổng phiếu</th><th>Phương thức / Ngày thu</th><th></th></tr></thead><tbody>
                {rows.map(row => <tr key={row.paymentId}><td><strong>#{row.paymentId}</strong></td><td>{readableLabel(row.apartmentNumber)}</td><td>{row.items.map(item => <div className="fee-label history-fee-label" key={item.apartmentFeeId}><FeeSticker group={item.feeGroup} name={item.feeName}/><span>{readableLabel(item.feeName)}<span className="muted-text"> · {item.feePeriod}</span></span></div>)}</td><td className="text-right text-green"><strong>{formatCurrency(row.receiptTotal)}</strong>{Number(row.matchedAmount)!==Number(row.receiptTotal)&&<div className="muted-text">Khớp bộ lọc: {formatCurrency(row.matchedAmount)}</div>}</td><td><MethodBadge method={row.paymentMethod}/><div className="muted-text">{formatDateTime(row.paidAt)}</div></td><td><button className="btn btn-secondary btn-sm" onClick={() => view(row.paymentId)}>Chi tiết</button></td></tr>)}
            </tbody></table></div>}
            <div className="table-pagination"><span>Trang {page + 1} · {history.loading?'Đang tải…':history.error?'—':history.data?.total ?? 0} phiếu</span><div><button className="btn btn-secondary btn-sm" disabled={!page || history.loading} onClick={() => { close(); setPage(p => p - 1) }}>Trước</button> <button className="btn btn-secondary btn-sm" disabled={history.loading || (page + 1) * 20 >= (history.data?.total ?? 0)} onClick={() => { close(); setPage(p => p + 1) }}>Sau</button></div></div>
        </section>
        {isAdmin && <CorrectionHistory key={auditRevision}/>}
        {correction && <CorrectionDialog kind="payment" id={correction.paymentId} amount={correction.receiptTotal} onClose={()=>setCorrection(null)} onDone={()=>{setCorrection(null);history.reload();setAuditRevision(n=>n+1)}}/>}
        {(detail || detailLoading || detailError) && (
            <ModalDialog className="receipt-dialog" title={detail ? `Biên lai thu #${detail.paymentId}` : 'Chi tiết biên lai'}
                onDismiss={close} footer={<>
                    <button type="button" className="btn btn-secondary" onClick={close}>Đóng</button>
                    {detail && isAdmin && <button type="button" className="btn btn-secondary" onClick={()=>{setCorrection(detail);close()}}>Hủy phiếu thu</button>}
                    {detail && <button type="button" className="btn btn-primary" onClick={() => window.print()}>In / Lưu PDF</button>}
                </>}>
                {detailLoading ? <p role="status">Đang tải phiếu thu…</p> : detailError ? <Feedback error={detailError} /> : <ReceiptPrint receipt={detail} preview />}
            </ModalDialog>
        )}
        {detail && <div className="history-receipt-output"><ReceiptPrint receipt={detail} /></div>}
    </div>
}
