export const feeNames = {SERVICE:'Phí dịch vụ', MANAGEMENT:'Phí quản lý', PARKING:'Phí gửi xe', ELECTRICITY:'Phí điện', WATER:'Phí nước', INTERNET:'Phí internet', DONATION:'Quỹ quyên góp', OTHER:'Khác'};
export const categories = {MANDATORY:'Bắt buộc', VOLUNTARY:'Tự nguyện', OTHER:'Khác'};
export const calculations = {AREA:'Theo diện tích', VEHICLE_INCREMENTAL:'Xe phát sinh (chưa lập toàn tòa)', VEHICLE:'Theo phương tiện', PROVIDER:'Theo nhà cung cấp', DONATION:'Theo số tiền quyên góp', FIXED:'Cố định', PER_UNIT:'Theo đơn vị'};
export const feeStatuses = {OPEN:'Đang mở', CLOSED:'Đóng', COMPLETED:'Đã hoàn thành', SCHEDULED:'Chưa mở'};
export const paymentStatuses = {OVERDUE:'Chậm thanh toán', UNPAID:'Chưa thanh toán', PARTIAL:'Thanh toán một phần', PAID:'Đã thanh toán'};
export const money = n => n == null ? 'Theo nhà cung cấp' : Number(n).toLocaleString('vi-VN', {maximumFractionDigits:2}) + ' đ';

export const parkingPrice = { MOTORBIKE: 70000, CAR: 1200000 };
export const parkingRates = [
    { price: parkingPrice.MOTORBIKE, unit: 'xe máy' },
    { price: parkingPrice.CAR, unit: 'ô tô' },
].map(({ price, unit }) => `${money(price)}/${unit}/tháng`);

export function feeUnitPrices(fee) {
    if (fee.feeCode === 'PARKING') return parkingRates;
    if (!Number.isFinite(Number(fee.unitPrice)) || Number(fee.unitPrice) <= 0) return [];

    const price = money(fee.unitPrice);
    if (fee.calculationType === 'AREA') return [`${price}/m²/tháng`];
    if (fee.calculationType !== 'PER_UNIT') return [price];

    const legacyUnit = fee.description?.trim().toLowerCase();
    if (legacyUnit === 'đồng/m²/tháng') return [`${price}/m²/tháng`];
    if (legacyUnit === 'đồng/xe/tháng') return [`${price}/xe/tháng`];
    return [`${price}/đơn vị`];
}
export const period = s => /^\d{4}-\d{2}$/.test(s || '') ? s.slice(5) + '-' + s.slice(0,4) : s || '—';
export const date = s => s ? s.slice(0,10).split('-').reverse().join('/') : '—';
export const errorText = e => e.response?.data?.message || e.response?.data?.detail || e.message || 'Không thể xử lý yêu cầu.';
const vietnamMonth = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit',
});

export function todayMonth(now = new Date()) {
    const parts = vietnamMonth.formatToParts(now);
    return {
        year: parts.find(part => part.type === 'year').value,
        month: parts.find(part => part.type === 'month').value,
    };
}

export function previousFeeMonth(now = new Date()) {
    const { year, month } = todayMonth(now);
    return new Date(Date.UTC(Number(year), Number(month) - 2, 1)).toISOString().slice(0, 7);
}
