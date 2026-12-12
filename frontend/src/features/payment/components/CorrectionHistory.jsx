import { useState } from 'react'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { formatCurrency, formatDateTime } from '../utils/formatters'

export default function CorrectionHistory() {
    const [page, setPage] = useState(0)
    const data = useRemote(workspaceApi.corrections, { page })
    const rows = data.data ?? []
    return <section className="surface">
        <div className="surface-heading"><h3>Lịch sử hủy phiếu / xóa khoản thu</h3><button className="btn btn-secondary" onClick={data.reload}>Làm mới</button></div>
        {data.loading ? <p>Đang tải…</p> : data.error ? <p role="alert">{data.error}</p> : !rows.length ? <p>Chưa có bản ghi ở trang này.</p> : <div className="table-responsive"><table className="data-table"><thead><tr><th>Thao tác</th><th>Căn hộ / khoản thu</th><th>Hoàn tiền</th><th>Lý do</th><th>Người thực hiện / thời gian</th></tr></thead><tbody>{rows.map(row=>{
            const original = typeof row.snapshot === 'string' ? JSON.parse(row.snapshot) : row.snapshot
            const canceled = row.actionType === 'CANCEL_PAYMENT'
            return <tr key={row.auditId}><td>{canceled ? 'Đã hủy phiếu' : 'Đã xóa khoản'} #{row.originalId}</td><td>{original.apartmentNumber ?? row.apartmentId}<details><summary>Xem dữ liệu gốc</summary>{canceled ? <><p>Ngày thu: {formatDateTime(original.paidAt)} · {original.collectorName || original.receivedBy}</p>{original.items?.map(item=><p key={item.paymentDetailId}>{item.charge.feeName} · {item.charge.feePeriod} · {formatCurrency(item.amountPaid)} (#{item.charge.apartmentFeeId})</p>)}</> : <p>{original.feeName} · {original.feePeriod} · {original.amountDue == null ? 'Chưa nhập hóa đơn' : formatCurrency(original.amountDue)}</p>}</details></td><td>{formatCurrency(row.refundAmount)}</td><td>{row.reason}</td><td>{row.actorName}<br/>{formatDateTime(row.correctedAt)}</td></tr>
        })}</tbody></table></div>}
        <div className="table-pagination"><span>Trang {page+1}</span><div><button className="btn btn-secondary btn-sm" disabled={!page || data.loading} onClick={()=>setPage(p=>p-1)}>Trước</button> <button className="btn btn-secondary btn-sm" disabled={rows.length < 50 || data.loading} onClick={()=>setPage(p=>p+1)}>Sau</button></div></div>
    </section>
}
