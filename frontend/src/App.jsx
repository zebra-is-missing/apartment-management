import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import FeeCollectionPage from './features/payment/pages/FeeCollectionPage'
import PaymentHistoryPage from './features/payment/pages/PaymentHistoryPage'
import PaymentStatisticsPage from './features/payment/pages/PaymentStatisticsPage'
import PaymentDebtPage from './features/payment/pages/PaymentDebtPage'
import PaymentOverviewPage from './features/payment/pages/PaymentOverviewPage'
import MockManagementPage from './features/payment/pages/MockManagementPage'
import MockSettingsPage from './features/payment/pages/MockSettingsPage'
import MainLayout from './layouts/MainLayout'

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<MainLayout />}>
                    <Route index element={<PaymentOverviewPage home />} />
                    <Route path="payments" element={<PaymentOverviewPage />} />
                    <Route path="payments/fees" element={<FeeCollectionPage />} />
                    <Route path="apartments" element={<MockManagementPage key="apartments" kind="apartments" />} />
                    <Route path="residents" element={<MockManagementPage key="residents" kind="residents" />} />
                    <Route path="settings" element={<MockSettingsPage />} />
                    <Route path="reports" element={<PaymentStatisticsPage />} />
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
