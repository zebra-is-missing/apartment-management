export const MAX_RECEIPT_ITEMS = 100

export function isFundFee(fee) {
    return fee.fund === true || fee.feeGroup === 'CONTRIBUTION' || fee.group === 'CONTRIBUTION'
        || fee.feeCode === 'DONATION' || fee.feeCode === 'CONTRIBUTION'
}

export function canCollect(fee) {
    return !isFundFee(fee) && ['UNPAID', 'OVERDUE'].includes(fee.paymentStatus) && (
        fee.requirement === 'VOLUNTARY' ||
        (fee.requirement === 'MANDATORY' && Number(fee.amountDue) > 0)
    )
}

export function sameReceipt(fee, first) {
    return !first || (fee.apartmentId === first.apartmentId && fee.requirement === first.requirement)
}
