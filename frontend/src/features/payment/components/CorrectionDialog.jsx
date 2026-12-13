import { useRef, useState } from 'react'
import ModalDialog from '../../../components/ui/ModalDialog'
import { workspaceApi } from '../api/workspaceApi'

export default function CorrectionDialog({ action, originalId, onDismiss, onComplete, children }) {
    const cancelling = action === 'CANCEL_PAYMENT'
    const label = cancelling ? 'hủy phiếu thu' : 'xóa khoản thu'
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [uncertain, setUncertain] = useState(false)
    const inFlight = useRef(false)

    async function reconcile() {
        const rows = await workspaceApi.corrections({ action, originalId })
        if (rows.length) {
            onComplete()
            return true
        }
        return false
    }

    async function execute(event) {
        event.preventDefault()
        if (inFlight.current) return
        const data = new FormData(event.currentTarget)
        const reason = String(data.get('reason') ?? '').trim()
        if (!uncertain && !reason) {
            setError('Vui lòng nhập lý do.')
            return
        }

        inFlight.current = true
        setBusy(true)
        setError('')
        try {
            if (uncertain) {
                if (!(await reconcile())) setError('Nhật ký chưa có thao tác này. Kiểm tra lại trước khi thực hiện lần nữa.')
                return
            }
            if (cancelling) await workspaceApi.cancelReceipt(originalId, { reason, refundConfirmed: true })
            else await workspaceApi.deleteCharge(originalId, { reason, deleteConfirmed: true })
            onComplete()
        } catch (failure) {
            if (failure.errorType === 'NETWORK' || failure.status >= 500 || failure.status === 404) {
                setUncertain(true)
                setError('Chưa xác nhận được kết quả. Hãy kiểm tra nhật ký trước khi gửi lại.')
            } else {
                setError(failure.message)
            }
        } finally {
            inFlight.current = false
            setBusy(false)
        }
    }

    return <ModalDialog className="receipt-dialog" title={`Xác nhận ${label} #${originalId}`} busy={busy} onDismiss={onDismiss}>
        {children}
        <form className="correction-form" onSubmit={execute}>
            <p className="muted-text">{cancelling
                ? 'Phiếu đã hủy được lưu trong nhật ký. Công nợ hoặc sổ quỹ và báo cáo sẽ cập nhật theo dữ liệu mới.'
                : 'Khoản thu sẽ được gỡ khỏi danh sách và công nợ. Thông tin trước khi xóa được lưu trong nhật ký.'}</p>
            <fieldset disabled={busy || uncertain}>
                <label className="workspace-field">Lý do
                    <textarea name="reason" rows={3} maxLength={1000} required />
                </label>
                <label className="correction-checkbox"><input type="checkbox" required />
                    {cancelling ? 'Tôi xác nhận đã xử lý hoàn tiền thủ công.' : 'Tôi xác nhận xóa khoản thu này.'}
                </label>
            </fieldset>
            {error && <p className="alert alert-error" role="alert">{error}</p>}
            <div className="page-actions">
                <button className="btn btn-secondary" type="button" disabled={busy} onClick={onDismiss}>Quay lại</button>
                <button className="btn btn-primary" type="submit" disabled={busy}>
                    {busy ? 'Đang xử lý…' : uncertain ? 'Kiểm tra kết quả' : `Xác nhận ${label}`}
                </button>
            </div>
        </form>
    </ModalDialog>
}
