const key = 'bluemoon.payment.pending'
export function readPendingPayment() {
    try { const value = JSON.parse(sessionStorage.getItem(key)); return value?.payload && value.amounts && Array.isArray(value.ids) ? value : null } catch { return null }
}
export function storePendingPayment(value) {
    try { if (value) sessionStorage.setItem(key, JSON.stringify(value)); else sessionStorage.removeItem(key) } catch { /* The visible pending state still prevents another submit in this page. */ }
}
export function matchesReceipt(pending, receipt) {
    if (Number(receipt.apartmentId) !== Number(pending.payload.apartmentId) || Number(receipt.receivedBy) !== Number(pending.payload.receivedBy) || receipt.paymentMethod !== pending.payload.paymentMethod) return false
    if (receipt.items.length !== pending.ids.length || !receipt.items.every(item => pending.ids.includes(Number(item.apartmentFeeId)))) return false
    return receipt.items.every(item => Math.round(Number(item.amountPaid) * 100) === pending.amounts[item.apartmentFeeId])
}
