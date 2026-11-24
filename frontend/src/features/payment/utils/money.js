export function cents(value) {
    const text = String(value ?? '').trim()
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) return null
    const [whole, fraction = ''] = text.split('.')
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}
export function sumMoney(values) {
    return values.reduce((sum, value) => sum + (cents(value) ?? 0), 0) / 100
}
