import axios from 'axios'
import { clearAuthSession, getAuthToken } from '../features/account/utils/authStorage'

export const ErrorType = {
    VALIDATION: 'VALIDATION',
    BUSINESS: 'BUSINESS',
    SERVER: 'SERVER',
    NETWORK: 'NETWORK',
    CANCELED: 'CANCELED',
}

const axiosClient = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000,
})

axiosClient.interceptors.request.use((config) => {
    const token = getAuthToken()
    if (token) {
        config.headers = config.headers || {}
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

axiosClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
        // 1. Xử lý trường hợp request bị hủy (AbortController / axios cancel)
        if (
            axios.isCancel(error) ||
            error.name === 'CanceledError' ||
            error.code === 'ERR_CANCELED'
        ) {
            const cancelError = new Error(error.message || 'Yêu cầu đã được hủy.')
            cancelError.name = 'CanceledError'
            cancelError.errorType = ErrorType.CANCELED
            cancelError.isCanceled = true
            cancelError.originalError = error
            return Promise.reject(cancelError)
        }

        // 2. Xử lý lỗi kết nối mạng / timeout (không nhận được response từ Backend)
        if (!error.response) {
            let networkMsg =
                'Không thể kết nối tới máy chủ Backend (localhost:8080). Hãy kiểm tra Spring Boot đã chạy chưa.'
            if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
                networkMsg = 'Yêu cầu tới máy chủ Backend bị quá thời gian chờ (timeout).'
            }
            const networkError = new Error(networkMsg)
            networkError.name = 'NetworkError'
            networkError.errorType = ErrorType.NETWORK
            networkError.originalError = error
            return Promise.reject(networkError)
        }

        // 3. Xử lý response lỗi từ Backend (cấu trúc ApiErrorResponse)
        const { status, data } = error.response

        if (status === 401) {
            clearAuthSession()
        }

        const hasValidationErrors =
            data &&
            typeof data.validationErrors === 'object' &&
            data.validationErrors !== null &&
            !Array.isArray(data.validationErrors) &&
            Object.keys(data.validationErrors).length > 0

        let displayMessage
        let errorType

        if (hasValidationErrors) {
            // Lỗi validation với danh sách trường cụ thể trong validationErrors (Map<String, String>)
            errorType = ErrorType.VALIDATION
            const fieldErrors = Object.entries(data.validationErrors)
                .map(([field, msg]) => `${field}: ${msg}`)
                .join('; ')
            displayMessage = `Lỗi dữ liệu (${fieldErrors})`
        } else if (status >= 500) {
            // Lỗi máy chủ nội bộ
            errorType = ErrorType.SERVER
            displayMessage =
                data?.message || `Lỗi hệ thống máy chủ (${status}). Vui lòng thử lại sau.`
        } else {
            // Lỗi nghiệp vụ hoặc client error (400, 404, 409...)
            errorType = ErrorType.BUSINESS
            displayMessage =
                data?.message ||
                data?.error ||
                (Array.isArray(data?.errors) ? data.errors.join(', ') : null) ||
                `Lỗi yêu cầu (${status})`
        }

        // Tạo Error object tùy biến mà vẫn bảo toàn đầy đủ metadata kỹ thuật
        const customError = new Error(displayMessage)
        customError.name = `${errorType.charAt(0) + errorType.slice(1).toLowerCase()}Error`
        customError.status = status
        customError.statusCode = status
        customError.response = error.response
        customError.data = data
        customError.validationErrors = hasValidationErrors ? data.validationErrors : null
        customError.errorType = errorType
        customError.originalError = error

        return Promise.reject(customError)
    }
)

export default axiosClient
