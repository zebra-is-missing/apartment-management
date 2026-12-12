import { previousMonth } from "../../fees/feeUi"

export const MAX_RECEIPT_ITEMS = 100

export function canCollect(fee) {
    if (['SERVICE','MANAGEMENT','PARKING','ELECTRICITY','WATER','INTERNET','OTHER'].includes(fee.feeCode)
        && /^\d{4}-(0[1-9]|1[0-2])$/.test(fee.feePeriod || '') && fee.feePeriod > previousMonth()) return false
    return fee.feeCode !== 'DONATION' && ['UNPAID', 'OVERDUE'].includes(fee.paymentStatus) && (
        fee.requirement === 'VOLUNTARY' ||
        (fee.requirement === 'MANDATORY' && Number(fee.amountDue) > 0)
    )
}

export function sameReceipt(fee, first) {
    return !first || (fee.apartmentId === first.apartmentId && fee.requirement === first.requirement)
}
