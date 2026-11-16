
import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

// Account
import LoginPage from "./features/account/pages/LoginPage";
import RegisterPage from "./features/account/pages/RegisterPage";

// Fees
import FeeList from "./features/fees/pages/FeeList";
import ApartmentFeeList from "./features/fees/pages/ApartmentFeeList";

// Apartment
import ApartmentList from "./features/apartments/pages/ApartmentList";

// Payment
import FeeCollectionPage from "./features/payment/pages/FeeCollectionPage";
import PaymentHistoryPage from "./features/payment/pages/PaymentHistoryPage";
import PaymentStatisticsPage from "./features/payment/pages/PaymentStatisticsPage";
import PaymentDebtPage from "./features/payment/pages/PaymentDebtPage";
import PaymentOverviewPage from "./features/payment/pages/PaymentOverviewPage";
import MockManagementPage from "./features/payment/pages/MockManagementPage";
import MockSettingsPage from "./features/payment/pages/MockSettingsPage";

// Layout
import MainLayout from "./layouts/MainLayout";

// Giữ nguyên giao diện và logic Fees
function FeesPage() {
  const [page, setPage] = useState("fees");

  return (
    <div style={{ padding: "20px" }}>
      <nav
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <button
          type="button"
          onClick={() => setPage("fees")}
          disabled={page === "fees"}
        >
          Quản lý loại phí
        </button>

        <button
          type="button"
          onClick={() => setPage("apartmentFees")}
          disabled={page === "apartmentFees"}
        >
          Quản lý khoản thu
        </button>
      </nav>

      {page === "fees" ? <FeeList /> : <ApartmentFeeList />}
    </div>
  );
}

export default function App() {
  const [currentAccount, setCurrentAccount] = useState(null);

  function handleLogout() {
    setCurrentAccount(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Account - không hiển thị sidebar */}
        <Route
          path="/login"
          element={<LoginPage onLogin={setCurrentAccount} />}
        />

        <Route
          path="/register"
          element={<RegisterPage />}
        />

        {/* Layout chính */}
        <Route
          path="/"
          element={
            <MainLayout
              account={currentAccount}
              onLogout={handleLogout}
            />
          }
        >
          {/* Home */}
          <Route index element={<PaymentOverviewPage home />} />

          {/* Fees */}
          <Route path="fees" element={<FeesPage />} />

          {/* Payment */}
          <Route
            path="payments"
            element={<PaymentOverviewPage />}
          />
          <Route
            path="payments/fees"
            element={<FeeCollectionPage />}
          />
          <Route
            path="payments/collect"
            element={<FeeCollectionPage />}
          />
          <Route
            path="payments/debts"
            element={<PaymentDebtPage />}
          />
          <Route
            path="payments/history"
            element={<PaymentHistoryPage />}
          />
          <Route
            path="payments/statistics"
            element={<PaymentStatisticsPage />}
          />

          {/* Apartment - dữ liệu thật */}
          <Route
            path="apartments"
            element={<ApartmentList />}
          />

          {/* Residents - mô phỏng */}
          <Route
            path="residents"
            element={
              <MockManagementPage
                key="residents"
                kind="residents"
              />
            }
          />

          {/* Settings */}
          <Route
            path="settings"
            element={<MockSettingsPage />}
          />

          {/* Reports */}
          <Route
            path="reports"
            element={<PaymentStatisticsPage />}
          />

          {/* Fallback */}
          <Route
            path="*"
            element={
              <Navigate to="/payments/collect" replace />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
