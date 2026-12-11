import { workspaceApi } from '../../payment/api/workspaceApi'
import { formatCurrency, formatDate } from '../../payment/utils/formatters'
import { sumMoney } from '../../payment/utils/money'

export async function printFeeNotice(apartmentId, period, apartmentNumber) {
    const popup = window.open('', '_blank', 'width=850,height=900')
    if (!popup) throw new Error('Vui lòng cho phép mở cửa sổ in.')
    try {
        const doc = popup.document
        doc.title = 'BlueMoon - Thông báo thu phí'
        doc.body.textContent = 'Đang tải thông báo…'
        const rows = await workspaceApi.obligations({ apartmentId, period })
        const required = rows.filter(row => row.requirement === 'MANDATORY')
        if (!required.length) throw new Error('Không có khoản phí bắt buộc trong kỳ đã chọn.')
        const unknown = required.filter(row => row.amountDue == null)
        const pending = required.filter(row => row.amountDue != null && Number(row.outstandingAmount) > 0)
        const style = doc.createElement('style')
        style.textContent = 'body{font:14px Arial,sans-serif;color:#172033;margin:30px}h1,h2{text-align:center}table{border-collapse:collapse;width:100%;margin:18px 0}th,td{padding:9px;border:1px solid #aaa;text-align:left}th{background:#eee}td:nth-child(n+2){text-align:right}p{line-height:1.5}@media print{button{display:none}}'
        doc.head.appendChild(style)
        doc.body.textContent = ''
        const add = (tag, value, parent = doc.body) => { const node = doc.createElement(tag); node.textContent = value; parent.appendChild(node); return node }
        add('h2', 'BAN QUẢN TRỊ CHUNG CƯ BLUEMOON')
        add('h1', 'THÔNG BÁO THU PHÍ')
        add('p', `Kính gửi căn hộ: ${apartmentNumber} | Kỳ thu: ${period}`)
        add('p', `Ngày lập: ${new Intl.DateTimeFormat('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())}`)
        add('p', 'Ban quản trị thông báo các khoản phí bắt buộc của căn hộ trong kỳ như sau:')
        const table = doc.createElement('table'); doc.body.appendChild(table)
        const line = (values, cellType) => { const tr = doc.createElement('tr'); table.appendChild(tr); values.forEach(value => add(cellType, String(value), tr)) }
        line(['Khoản phí', 'Phải đóng', 'Đã đóng', 'Còn phải đóng', 'Hạn thanh toán'], 'th')
        required.forEach(row => line([row.feeName, row.amountDue == null ? 'Chưa có hóa đơn' : formatCurrency(row.amountDue), formatCurrency(row.collectedAmount), row.amountDue == null ? 'Chưa xác định' : formatCurrency(row.outstandingAmount), row.dueDate ? formatDate(row.dueDate) : '—'], 'td'))
        add('p', `Tổng còn phải đóng (đã xác định): ${formatCurrency(sumMoney(pending.map(row => row.outstandingAmount)))}`)
        if (unknown.length) add('p', `Lưu ý: ${unknown.length} khoản chưa có hóa đơn. Tổng trên chưa bao gồm các khoản này.`)
        add('p', 'Thông báo này không phải biên lai và không xác nhận đã nhận tiền. Vui lòng thanh toán theo hướng dẫn của Ban quản trị.')
        add('p', 'Đại diện Ban quản trị (ký, ghi rõ họ tên)')
        const button = add('button', 'In / Lưu PDF'); button.onclick = () => popup.print()
        popup.focus()
    } catch (error) { popup.close(); throw error }
}
