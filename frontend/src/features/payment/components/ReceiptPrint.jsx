import { formatCurrency, formatDateTime, getPaymentMethodLabel } from '../utils/formatters'
import { readableLabel } from '../utils/labels'

export default function ReceiptPrint({ receipt }) {
    return <article className="receipt-print">
        <div className="receipt-brand"><strong>BAN QUẢN TRỊ CHUNG CƯ BLUEMOON</strong><span>Mã phiếu: #{receipt.paymentId}</span></div>
        <h2>BIÊN LAI THU TIỀN</h2><p className="receipt-date">{formatDateTime(receipt.paidAt)}</p>
        <p><strong>Căn hộ:</strong> {readableLabel(receipt.apartmentNumber)}</p>
        <p><strong>Người thu:</strong> {readableLabel(receipt.collectorName) || 'Chưa xác định'}</p>
        <p><strong>Phương thức:</strong> {getPaymentMethodLabel(receipt.paymentMethod)}</p>
        <table className="data-table"><thead><tr><th>Khoản thu</th><th>Tính chất</th><th>Kỳ / Đợt thu</th><th className="text-right">Thực thu</th></tr></thead><tbody>{receipt.items.map(item => <tr key={item.apartmentFeeId}><td>{readableLabel(item.feeName)}</td><td>{item.requirement === 'VOLUNTARY' ? 'Tự nguyện' : item.requirement === 'MANDATORY' ? 'Bắt buộc' : 'Chưa phân loại'}</td><td>{item.feePeriod}</td><td className="text-right">{formatCurrency(item.amountPaid)}</td></tr>)}</tbody></table>
        <div className="total-row"><strong>Tổng tiền đã thu</strong><strong>{formatCurrency(receipt.receiptTotal)}</strong></div>
        <div className="receipt-signatures"><div>Người nộp tiền<small>(Ký, ghi rõ họ tên)</small></div><div>Người thu tiền<small>(Ký, ghi rõ họ tên)</small><span>{readableLabel(receipt.collectorName)}</span></div></div>
    </article>
}
