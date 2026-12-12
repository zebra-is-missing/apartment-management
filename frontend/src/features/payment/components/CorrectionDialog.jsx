import { useRef, useState } from 'react'
import ModalDialog from '../../../components/ui/ModalDialog'
import { workspaceApi } from '../api/workspaceApi'
import { formatCurrency } from '../utils/formatters'
import '../../fees/fees.css'

export default function CorrectionDialog({ kind, id, amount, onDone, onClose }) {
    const cancel = kind === 'payment'
    const [reason, setReason] = useState('')
    const [confirmed, setConfirmed] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const lock = useRef(false)
    async function submit(event) {
        event.preventDefault()
        if (lock.current || !reason.trim() || !confirmed) return
        lock.current = true; setBusy(true); setError('')
        try {
            if (cancel) await workspaceApi.cancelPayment(id, { reason: reason.trim(), refundConfirmed: true })
            else await workspaceApi.deleteCharge(id, { reason: reason.trim(), deleteConfirmed: true })
            window.dispatchEvent(new Event('payment-recorded'))
            onDone()
        } catch (err) {
            const message = err.message || 'Không thể lưu.'
            const uncertain = !err.status || err.status >= 500
            const hint = uncertain || err.status === 404 || err.status === 409
                ? (cancel
                    ? ' Kiểm tra lịch sử hủy/xóa và trạng thái phiếu trước khi thử lại. Không hoàn tiền lần nữa.'
                    : ' Kiểm tra lịch sử hủy/xóa và danh sách khoản thu trước khi thử lại.')
                : ''
            setError(message + hint)
        } finally { lock.current = false; setBusy(false) }
    }
    return <ModalDialog title={cancel ? `Hủy phiếu thu #${id}` : `Xóa khoản thu #${id}`} busy={busy} onDismiss={onClose}>
        <form className="fee-form" onSubmit={submit}>
            <p>{cancel ? `Hủy toàn bộ phiếu, hoàn lại ${formatCurrency(amount)} và cập nhật tất cả khoản thu trong phiếu. Chỉ xác nhận sau khi đã thực sự hoàn tiền.` : 'Khoản thu sẽ được loại khỏi danh sách và công nợ. Không phát sinh hoàn tiền. Lịch sử gốc và lý do xóa vẫn được lưu.'}</p>
            <label>Lý do {cancel ? 'hủy' : 'xóa'}<textarea required maxLength={1000} rows={4} value={reason} disabled={busy} onChange={e=>{setReason(e.target.value);setError('')}}/></label>
            <label className="correction-confirmation"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>{setConfirmed(e.target.checked);setError('')}}/> {cancel ? 'Tôi xác nhận đã hoàn toàn bộ tiền thực nhận' : 'Tôi xác nhận xóa khoản thu này'}</label>
            {error && <p role="alert" className="fee-error">{error}</p>}
            <div className="fee-actions"><button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>Quay lại</button><button type="submit" className="btn btn-primary" disabled={busy || !reason.trim() || !confirmed}>{busy ? 'Đang lưu…' : cancel ? 'Xác nhận hủy phiếu' : 'Xác nhận xóa'}</button></div>
        </form>
    </ModalDialog>
}
