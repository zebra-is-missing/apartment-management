import { FeeSticker } from '../components/FeeVisuals'
import { PaymentTabs } from '../components/DashboardUI'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import { readableLabel } from '../utils/labels'
import { formatCurrency, formatDate } from '../utils/formatters'
import { sumMoney } from '../utils/money'
import { downloadWorkbook } from '../utils/xlsx'
import { feeCollectionPath } from '../paymentPaths'
import { canCollect, MAX_RECEIPT_ITEMS, sameReceipt } from '../utils/collectionSelection'

export default function PaymentDebtPage() {
    const catalog = useRemote(workspaceApi.options)
    const [filters, setFilters] = useState({ apartmentId: '', group: '', period: '' })
    const [selected, setSelected] = useState([])
    const location = useLocation()
    const navigate = useNavigate()
    const overdueOnly = new URLSearchParams(location.search).get('overdue') === 'true'
    const setOverdueOnly = checked => {
        setSelected([])
        const params = new URLSearchParams(location.search)
        if (checked) params.set('overdue', 'true')
        else params.delete('overdue')
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: true })
    }
    const records = useRemote(workspaceApi.obligations, Object.fromEntries(Object.entries(filters).filter(([, value]) => value)))
    const rows = (records.data ?? []).filter(row => row.requirement === 'MANDATORY' && Number(row.outstandingAmount) > 0 && (!overdueOnly || row.overdue))
    const chosen = rows.filter(row => selected.includes(row.apartmentFeeId) && canCollect(row))
    const update = (key, value) => {
        setSelected([])
        setFilters(previous => ({ ...previous, [key]: value }))
    }
    const startCollection = () => {
        if (!chosen.length) return
        navigate(feeCollectionPath({
            apartmentId: chosen[0].apartmentId,
            apartmentFeeIds: chosen.map(row => row.apartmentFeeId),
        }))
    }
    const debt = sumMoney(rows.map(row => row.outstandingAmount))
    const overdueDebt = sumMoney(rows.filter(row => row.overdue).map(row => row.outstandingAmount))
    const exportDebt = () => downloadWorkbook('cong-no-can-ho.xlsx', { title: 'BLUEMOON · CÔNG NỢ PHÍ BẮT BUỘC', subtitle: `Theo bộ lọc hiện tại · ${overdueOnly ? 'Chỉ quá hạn' : 'Tất cả công nợ'} · Không bao gồm đóng góp tự nguyện`, columns: [{ key: 'apartmentNumber', label: 'Căn hộ' }, { key: 'feeName', label: 'Khoản thu' }, { key: 'feePeriod', label: 'Kỳ thu' }, { key: 'dueDate', label: 'Hạn đóng' }, { key: 'amountDue', label: 'Phải đóng', type: 'money' }, { key: 'collectedAmount', label: 'Đã thu', type: 'money' }, { key: 'outstandingAmount', label: 'Còn thiếu', type: 'money' }, { key: 'overdueDays', label: 'Số ngày quá hạn' }], rows: rows.map(row => ({ ...row, apartmentNumber: readableLabel(row.apartmentNumber), feeName: readableLabel(row.feeName), dueDate: formatDate(row.dueDate) })) })
    return <div className="page-container"><div className="page-header"><div><div className="page-eyebrow">THEO DÕI THANH TOÁN</div><h2>Công nợ & quá hạn</h2><p className="muted-text">Chỉ theo dõi các khoản bắt buộc đã được lập. Không tính nợ cho đóng góp tự nguyện.</p></div><div className="page-actions"><button className="btn btn-secondary" disabled={records.loading || !!records.error} onClick={exportDebt}>Xuất Excel</button><button type="button" className="btn btn-primary" disabled={!chosen.length} onClick={startCollection}>Thu phí{chosen.length ? ` (${chosen.length})` : ''}</button></div></div>
        <PaymentTabs />
        <Feedback error={catalog.error || records.error} retry={() => { records.reload(); catalog.reload() }} />
        <div className="workspace-filters"><SelectField label="Căn hộ" value={filters.apartmentId} onChange={v => update('apartmentId', v)} options={catalog.data?.apartments} /><SelectField label="Loại phí" value={filters.group} onChange={v => update('group', v)} options={catalog.data?.groups?.filter(g => g.id !== 'CONTRIBUTION')} /><SelectField label="Kỳ thu" value={filters.period} onChange={v => update('period', v)} options={catalog.data?.periods} /><label className="checkbox-field"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ khoản quá hạn</label></div>
        <div className="stats-grid">{[{ label: 'Còn phải thu', value: debt }, { label: 'Trong đó đã quá hạn', value: overdueDebt }, { label: 'Căn hộ còn nợ', value: new Set(rows.map(row => row.apartmentId)).size, count: true }].map(card => <section className="stat-card" key={card.label}><span className="stat-title">{card.label}</span><strong className="stat-value">{records.loading ? 'Đang tải…' : records.error ? '—' : card.count ? card.value : formatCurrency(card.value)}</strong></section>)}</div>
        <section className="table-card">
            <div className="surface-heading">
                <div><h3>Các khoản còn nợ</h3><p>Chọn các khoản cùng căn hộ để lập một phiếu thu.</p></div>
                {chosen.length > 0 && (
                    <div className="page-actions">
                        <strong role="status">{chosen.length} khoản · {formatCurrency(sumMoney(chosen.map(row => row.outstandingAmount)))}</strong>
                        <button type="button" className="btn btn-primary btn-sm" onClick={startCollection}>Thu phí</button>
                    </div>
                )}
            </div>
            {records.loading ? <div className="state-box">Đang tải công nợ…</div> : records.error ? <div className="state-box">Không thể tải công nợ.</div> : !rows.length ? <div className="state-box">Không có công nợ phù hợp với bộ lọc.</div> : (
                <div className="table-responsive">
                    <table className="data-table">
                        <thead><tr><th>Chọn</th><th>Căn hộ</th><th>Khoản thu</th><th>Kỳ thu</th><th>Hạn đóng</th><th>Trạng thái</th><th className="text-right">Còn thiếu</th></tr></thead>
                        <tbody>{rows.map(row => {
                            const checked = chosen.includes(row)
                            const unavailable = !canCollect(row) || !sameReceipt(row, chosen[0]) || (!checked && chosen.length >= MAX_RECEIPT_ITEMS)
                            return (
                                <tr key={row.apartmentFeeId} className={checked ? 'row-selected' : undefined}>
                                    <td>
                                        <input type="checkbox" checked={checked} disabled={unavailable}
                                            aria-label={`Chọn ${readableLabel(row.feeName)} căn ${readableLabel(row.apartmentNumber)}, khoản #${row.apartmentFeeId}`}
                                            onChange={event => {
                                                const id = row.apartmentFeeId
                                                setSelected(event.target.checked ? [...selected, id] : selected.filter(item => item !== id))
                                            }} />
                                    </td>
                                    <td><strong>{readableLabel(row.apartmentNumber)}</strong></td>
                                    <td><div className="fee-label"><FeeSticker group={row.feeGroup} name={row.feeName}/><span>{readableLabel(row.feeName)}</span></div></td>
                                    <td>{row.feePeriod}</td>
                                    <td>{formatDate(row.dueDate)}</td>
                                    <td>{row.overdue ? <span className="overdue-text">Quá hạn {row.overdueDays} ngày</span> : 'Trong hạn'}</td>
                                    <td className="text-right">{formatCurrency(row.outstandingAmount)}</td>
                                </tr>
                            )
                        })}</tbody>
                    </table>
                </div>
            )}
        </section>
    </div>
}
