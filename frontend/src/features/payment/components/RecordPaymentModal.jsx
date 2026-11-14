import { useState } from 'react'
import {
    formatCurrency,
    getApartmentDisplayName,
    getFeeDisplayName,
} from '../utils/formatters'

export default function RecordPaymentModal({
    isOpen,
    selectedFees,
    submitting,
    onClose,
    onSubmit,
}) {
    const [paymentMethod, setPaymentMethod] = useState('CASH')
    const [receivedBy, setReceivedBy] = useState('')
    const [localError, setLocalError] = useState('')

    if (!isOpen || !selectedFees || selectedFees.length === 0) return null

    const apartmentId = selectedFees[0].apartmentId
    const totalAmount = selectedFees.reduce(
        (sum, item) => sum + Number(item.amountDue || 0),
        0
    )

    const handleFormSubmit = (e) => {
        e.preventDefault()
        const receiverId = Number(receivedBy)
        if (!Number.isSafeInteger(receiverId) || receiverId <= 0) {
            setLocalError('Vui lòng nhập ID người thu hợp lệ (lớn hơn 0).')
            return
        }
        setLocalError('')
        onSubmit({
            apartmentId,
            apartmentFeeIds: selectedFees.map((f) => f.apartmentFeeId),
            paymentMethod,
            receivedBy: receiverId,
        })
    }

    return (
        <div className="modal-backdrop" onClick={submitting ? undefined : onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Ghi nhận thanh toán</h3>
                    <button type="button" className="icon-btn" onClick={onClose} disabled={submitting}>
                        ✕
                    </button>
                </div>

                <form onSubmit={handleFormSubmit}>
                    <div className="modal-body">
                        <div className="info-box">
                            <div>
                                <span>Căn hộ:</span>{' '}
                                <strong>{getApartmentDisplayName(apartmentId)}</strong>
                            </div>
                            <div>
                                <span>Số khoản thu đã chọn:</span>{' '}
                                <strong>{selectedFees.length} khoản</strong>
                            </div>
                        </div>

                        <div className="selected-fee-list">
                            {selectedFees.map((fee) => (
                                <div key={fee.apartmentFeeId} className="selected-fee-item">
                                    <div>
                                        <strong>{getFeeDisplayName(fee.feeId)}</strong>
                                        <div className="muted-text">
                                            Mã nghĩa vụ #{fee.apartmentFeeId} • Kỳ {fee.feePeriod}
                                        </div>
                                    </div>
                                    <strong>{formatCurrency(fee.amountDue)}</strong>
                                </div>
                            ))}
                        </div>

                        <div className="total-row">
                            <span>Tổng tiền thanh toán:</span>
                            <strong className="total-highlight">{formatCurrency(totalAmount)}</strong>
                        </div>

                        <div className="form-group">
                            <label htmlFor="paymentMethod">Phương thức thanh toán</label>
                            <select
                                id="paymentMethod"
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                disabled={submitting}
                            >
                                <option value="CASH">Tiền mặt (CASH)</option>
                                <option value="BANK_TRANSFER">Chuyển khoản ngân hàng (BANK_TRANSFER)</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="receivedBy">Mã nhân viên thu (receivedBy)</label>
                            <input
                                id="receivedBy"
                                type="number"
                                min="1"
                                value={receivedBy}
                                onChange={(e) => setReceivedBy(e.target.value)}
                                placeholder="Nhập mã người thu"
                                disabled={submitting}
                            />
                        </div>

                        {localError && <div className="alert alert-error">{localError}</div>}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Hủy
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Đang xử lý...' : 'Xác nhận đã thu tiền'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
