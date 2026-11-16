/**
 * Định dạng số tiền VND.
 * - Xử lý an toàn null, undefined, chuỗi rỗng và chuỗi không hợp lệ.
 * - Bảo toàn phần thập phân của BigDecimal trả về từ Backend (nếu có, tối đa 2 chữ số).
 *
 * @param {number|string|null|undefined} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
    if (amount === null || amount === undefined || amount === '') {
        return '0 ₫'
    }

    const value = Number(amount)
    if (Number.isNaN(value)) {
        return '—'
    }

    const hasDecimals = !Number.isInteger(value)

    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
    }).format(value)
}

/**
 * Định dạng ngày (chỉ ngày, không có giờ).
 * - Xử lý an toàn null, undefined và chuỗi ngày không hợp lệ.
 *
 * @param {string|number|Date|null|undefined} dateValue
 * @returns {string}
 */
export function formatDate(dateValue) {
    if (dateValue === null || dateValue === undefined || dateValue === '') {
        return '—'
    }

    const date = new Date(dateValue)
    if (Number.isNaN(date.getTime())) {
        return '—'
    }

    return date.toLocaleDateString('vi-VN')
}

/**
 * Định dạng ngày và giờ.
 * - Xử lý an toàn null, undefined và chuỗi ngày giờ không hợp lệ.
 *
 * @param {string|number|Date|null|undefined} dateTimeValue
 * @returns {string}
 */
export function formatDateTime(dateTimeValue) {
    if (dateTimeValue === null || dateTimeValue === undefined || dateTimeValue === '') {
        return '—'
    }

    const date = new Date(dateTimeValue)
    if (Number.isNaN(date.getTime())) {
        return '—'
    }

    return date.toLocaleString('vi-VN')
}

/**
 * Hiển thị tên khoản phí.
 * - Không giả định ID 781, 782, 783 tương ứng với khoản phí cố định nào.
 * - Nếu có `feeName` tùy chọn thì ưu tiên hiển thị.
 * - Fallback hiển thị rõ ràng: "Khoản phí #<id>".
 *
 * @param {number|string|null|undefined} feeId
 * @param {string} [feeName]
 * @returns {string}
 */
export function getFeeDisplayName(feeId, feeName) {
    if (feeName && String(feeName).trim()) {
        return String(feeName).trim()
    }
    if (feeId !== null && feeId !== undefined && feeId !== '') {
        return `Khoản phí #${feeId}`
    }
    return '—'
}

/**
 * Hiển thị tên căn hộ.
 * - Không giả định 131, 132 là toàn bộ căn hộ trong hệ thống.
 * - Nếu có `apartmentLabel` tùy chọn thì ưu tiên hiển thị.
 * - Fallback hiển thị rõ ràng: "Căn hộ #<id>".
 *
 * @param {number|string|null|undefined} apartmentId
 * @param {string} [apartmentLabel]
 * @returns {string}
 */
export function getApartmentDisplayName(apartmentId, apartmentLabel) {
    if (apartmentLabel && String(apartmentLabel).trim()) {
        return String(apartmentLabel).trim()
    }
    if (apartmentId !== null && apartmentId !== undefined && apartmentId !== '') {
        return `Căn hộ #${apartmentId}`
    }
    return '—'
}

/**
 * Hiển thị nhãn phương thức thanh toán.
 *
 * @param {string|null|undefined} method
 * @returns {string}
 */
export function getPaymentMethodLabel(method) {
    if (method === 'CASH') return 'Tiền mặt'
    if (method === 'BANK_TRANSFER') return 'Chuyển khoản'
    return method || '—'
}
