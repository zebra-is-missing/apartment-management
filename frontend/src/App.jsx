import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import FeeCollectionPage from './features/payment/pages/FeeCollectionPage'
import PaymentHistoryPage from './features/payment/pages/PaymentHistoryPage'
import PaymentStatisticsPage from './features/payment/pages/PaymentStatisticsPage'
import PaymentDebtPage from './features/payment/pages/PaymentDebtPage'
import MainLayout from './layouts/MainLayout'

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<MainLayout />}>
                    <Route index element={<Navigate to="/payments/collect" replace />} />
                    <Route path="payments/collect" element={<FeeCollectionPage />} />
                    <Route path="payments/debts" element={<PaymentDebtPage />} />
                    <Route path="payments/history" element={<PaymentHistoryPage />} />
                    <Route path="payments/statistics" element={<PaymentStatisticsPage />} />
                    <Route path="*" element={<Navigate to="/payments/collect" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    )
}
