import axiosClient from '../../../api/axiosClient'

export const paymentApi = {
    // Lấy danh sách nghĩa vụ đóng phí của 1 căn hộ
    getApartmentFeesByApartmentId: (apartmentId, config = {}) =>
        axiosClient.get(`/apartment-fees/apartment/${apartmentId}`, config),

    // Lấy thống kê tổng phải thu, đã thu, còn thiếu
    getPaymentStatistics: (config = {}) =>
        axiosClient.get('/payments/statistics', config),

    // Ghi nhận thanh toán mới
    confirmPayment: (payload, config = {}) =>
        axiosClient.post('/payments', payload, config),

    // Lấy lịch sử thanh toán theo căn hộ
    getPaymentsByApartmentId: (apartmentId, config = {}) =>
        axiosClient.get(`/payments/apartment/${apartmentId}`, config),

    // Lấy lịch sử thanh toán theo nhân viên thu
    getPaymentsByReceivedBy: (receivedBy, config = {}) =>
        axiosClient.get(`/payments/received-by/${receivedBy}`, config),

    // Xem chi tiết 1 phiếu thu kèm danh sách khoản phí đã thanh toán
    getPaymentDetails: (paymentId, config = {}) =>
        axiosClient.get(`/payments/${paymentId}/details`, config),
}
