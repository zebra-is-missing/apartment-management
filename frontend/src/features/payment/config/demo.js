// Explicit opt-in: these IDs describe the separate payment-sandbox seed only.
export const paymentDemo = import.meta.env.MODE === 'payment-demo'
export const demoApartments = paymentDemo ? [
    { id: '131', label: '131 — TEST-A101 · Chưa đóng' },
    { id: '132', label: '132 — TEST-A102 · Đóng một số khoản' },
    { id: '133', label: '133 — TEST-A201 · Đã đóng hết' },
    { id: '134', label: '134 — TEST-A202 · Không có khoản phí' },
    { id: '135', label: '135 — TEST-A301 · Hai kỳ phí' },
] : []
export const demoCollectors = paymentDemo ? [
    { id: '66', label: '66 — Nhân viên thu thử 66' },
    { id: '67', label: '67 — Nhân viên thu thử 67' },
] : []
