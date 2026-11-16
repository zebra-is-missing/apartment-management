
import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

// Fees
import FeeList from "./features/fees/pages/FeeList";
import ApartmentFeeList from "./features/fees/pages/ApartmentFeeList";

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

      {page === "fees" ? (
        <FeeList />
      ) : (
        <ApartmentFeeList />
      )}
    </div>
  );
}

// App chính
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          {/* Home */}
          <Route index element={<PaymentOverviewPage home />} />

          {/* Fees - giữ nguyên cả 2 trang và nút chuyển */}
          <Route path="fees" element={<FeesPage />} />

          {/* Payment */}
          <Route path="payments" element={<PaymentOverviewPage />} />
          <Route path="payments/fees" element={<FeeCollectionPage />} />
          <Route path="payments/collect" element={<FeeCollectionPage />} />
          <Route path="payments/debts" element={<PaymentDebtPage />} />
          <Route path="payments/history" element={<PaymentHistoryPage />} />
          <Route
            path="payments/statistics"
            element={<PaymentStatisticsPage />}
          />

          {/* Management */}
          <Route
            path="apartments"
            element={
              <MockManagementPage
                key="apartments"
                kind="apartments"
              />
            }
          />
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
          <Route path="settings" element={<MockSettingsPage />} />

          {/* Reports */}
          <Route path="reports" element={<PaymentStatisticsPage />} />

          {/* Fallback */}
          <Route
            path="*"
            element={<Navigate to="/payments/collect" replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
