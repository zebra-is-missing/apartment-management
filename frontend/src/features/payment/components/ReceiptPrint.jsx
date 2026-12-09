import { NatureBadge, MethodBadge } from './FeeVisuals'
import { formatCurrency, formatDateTime } from '../utils/formatters'
import { readableLabel } from '../utils/labels'

export default function ReceiptPrint({ receipt, preview = false }) {
    return <article className={preview ? 'receipt-preview' : 'receipt-print'}>
        {!preview && <>
            <div className="receipt-brand"><strong>BAN QUẢN TRỊ CHUNG CƯ BLUEMOON</strong><span>Mã phiếu: #{receipt.paymentId}</span></div>
            <h2>BIÊN LAI THU TIỀN</h2>
        </>}
        <dl className="receipt-fields">
            <div><dt>Căn hộ</dt><dd>{readableLabel(receipt.apartmentNumber)}</dd></div>
            <div><dt>Người thu</dt><dd>{readableLabel(receipt.collectorName) || 'Chưa xác định'}</dd></div>
            <div><dt>Thời gian thu</dt><dd>{formatDateTime(receipt.paidAt)}</dd></div>
            <div><dt>Phương thức</dt><dd><MethodBadge method={receipt.paymentMethod}/></dd></div>
        </dl>
        <div className={preview ? 'table-responsive receipt-items' : undefined}>
            <table className="data-table"><thead><tr><th>Khoản thu</th><th>Tính chất</th><th>Kỳ / Đợt thu</th><th className="text-right">Thực thu</th></tr></thead><tbody>{receipt.items.map(item => <tr key={item.apartmentFeeId}><td>{readableLabel(item.feeName)}</td><td><NatureBadge requirement={item.requirement}/></td><td>{item.feePeriod}</td><td className="text-right">{formatCurrency(item.amountPaid)}</td></tr>)}</tbody></table>
        </div>
        <div className="total-row"><strong>Tổng tiền đã thu</strong><strong>{formatCurrency(receipt.receiptTotal)}</strong></div>
        {!preview && <div className="receipt-signatures"><div>Người nộp tiền<small>(Ký, ghi rõ họ tên)</small></div><div>Người thu tiền<small>(Ký, ghi rõ họ tên)</small><span>{readableLabel(receipt.collectorName)}</span></div></div>}
    </article>
}
