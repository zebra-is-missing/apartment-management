import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

// Account
import LoginPage from "./features/account/pages/LoginPage";
import RegisterPage from "./features/account/pages/RegisterPage";
import {
  AUTH_CHANGED_EVENT,
  clearAuthSession,
  getStoredAccount,
} from "./features/account/utils/authStorage";
import { isAdminRole } from "./features/account/utils/roles";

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

function FeesPage({ isAdmin }) {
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
          className={`btn ${page === "fees" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setPage("fees")}
        >
          {isAdmin ? "Quản lý loại phí" : "Danh sách loại phí"}
        </button>

        <button
          type="button"
          className={`btn ${
            page === "apartmentFees" ? "btn-primary" : "btn-secondary"
          }`}
          onClick={() => setPage("apartmentFees")}
        >
          {isAdmin ? "Quản lý khoản thu" : "Danh sách khoản thu"}
        </button>
      </nav>

      {page === "fees" ? (
        <FeeList isAdmin={isAdmin} />
      ) : (
        <ApartmentFeeList isAdmin={isAdmin} />
      )}
    </div>
  );
}

function RequireAuth({ account, children }) {
  const location = useLocation();
  if (!account) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  return children;
}

function RequireAdmin({ account, children }) {
  if (!isAdminRole(account?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  const [currentAccount, setCurrentAccount] = useState(getStoredAccount);

  useEffect(() => {
    const syncAuth = () => setCurrentAccount(getStoredAccount());
    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  function handleLogout() {
    clearAuthSession();
    setCurrentAccount(null);
  }

  const isAdmin = isAdminRole(currentAccount?.role);

  return (
    <BrowserRouter>
      <Routes>
        {/* Account - không hiển thị sidebar */}
        <Route
          path="/login"
          element={
            currentAccount ? (
              <Navigate to="/" replace />
            ) : (
              <LoginPage onLogin={setCurrentAccount} />
            )
          }
        />

        <Route
          path="/register"
          element={
            currentAccount ? <Navigate to="/" replace /> : <RegisterPage />
          }
        />

        {/* Layout chính - bắt buộc đăng nhập */}
        <Route
          path="/"
          element={
            <RequireAuth account={currentAccount}>
              <MainLayout
                account={currentAccount}
                onLogout={handleLogout}
              />
            </RequireAuth>
          }
        >
          {/* Home */}
          <Route
            index
            element={<PaymentOverviewPage home account={currentAccount} />}
          />

          {/* Fees */}
          <Route path="fees" element={<FeesPage isAdmin={isAdmin} />} />

          {/* Payment */}
          <Route
            path="payments"
            element={<PaymentOverviewPage account={currentAccount} />}
          />
          <Route
            path="payments/fees"
            element={<FeeCollectionPage account={currentAccount} />}
          />
          <Route
            path="payments/collect"
            element={<FeeCollectionPage account={currentAccount} />}
          />
          <Route path="payments/debts" element={<PaymentDebtPage />} />
          <Route path="payments/history" element={<PaymentHistoryPage />} />
          <Route
            path="payments/statistics"
            element={<PaymentStatisticsPage />}
          />

          {/* Apartment - dữ liệu thật */}
          <Route
            path="apartments"
            element={<ApartmentList isAdmin={isAdmin} />}
          />

          {/* Residents - mô phỏng */}
          <Route
            path="residents"
            element={
              <MockManagementPage key="residents" kind="residents" />
            }
          />

          {/* Settings - chỉ Ban quản trị */}
          <Route
            path="settings"
            element={
              <RequireAdmin account={currentAccount}>
                <MockSettingsPage />
              </RequireAdmin>
            }
          />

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
