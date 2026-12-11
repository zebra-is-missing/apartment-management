export const MAX_RECEIPT_ITEMS = 100

export function canCollect(fee) {
    return fee.feeCode !== 'DONATION' && ['UNPAID', 'OVERDUE'].includes(fee.paymentStatus) && (
        fee.requirement === 'VOLUNTARY' ||
        (fee.requirement === 'MANDATORY' && Number(fee.amountDue) > 0)
    )
}

export function sameReceipt(fee, first) {
    return !first || (fee.apartmentId === first.apartmentId && fee.requirement === first.requirement)
}
