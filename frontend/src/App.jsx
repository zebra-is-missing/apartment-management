import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from "react-router-dom";

// Account
import LoginPage from "./features/account/pages/LoginPage";
import AccountPage from "./features/account/pages/AccountPage";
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
import ApartmentDetailsPage from "./features/apartments/pages/ApartmentDetailsPage";

// Payment
import FundCollectionPage from "./features/payment/pages/FundCollectionPage";
import FeeCollectionPage from "./features/payment/pages/FeeCollectionPage";
import PaymentHistoryPage from "./features/payment/pages/PaymentHistoryPage";
import PaymentCorrectionsPage from "./features/payment/pages/PaymentCorrectionsPage";
import PaymentStatisticsPage from "./features/payment/pages/PaymentStatisticsPage";
import PaymentDebtPage from "./features/payment/pages/PaymentDebtPage";
import PaymentOverviewPage from "./features/payment/pages/PaymentOverviewPage";
import BuildingSettingsPage from "./features/apartments/pages/BuildingSettingsPage";
import ResidentDetailsPage from "./features/residents/pages/ResidentDetailsPage";

//Residents
import ResidentsPage from "./features/residents/pages/ResidentsPage";

// Layout
import MainLayout from "./layouts/MainLayout";

function FeesPage({ isAdmin }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = searchParams.get("tab") === "apartmentFees" ? "apartmentFees" : "fees";

  function setPage(tab) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (tab === "apartmentFees") next.set("tab", tab);
      else next.delete("tab");
      return next;
    });
  }

  return (
    <div className="page-container">
      <header className="page-header"><h2>Thiết lập phí</h2></header>
      <nav className="payment-tabs" aria-label="Thiết lập phí">
        <button
          type="button"
          aria-pressed={page === "fees"}
          className={page === "fees" ? "active" : undefined}
          onClick={() => setPage("fees")}
        >
          Danh mục phí
        </button>

        <button
          type="button"
          className={page === "apartmentFees" ? "active" : undefined}
          aria-pressed={page === "apartmentFees"}
          onClick={() => setPage("apartmentFees")}
        >
          Khoản thu đã lập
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
          <Route path="payments/funds" element={<FundCollectionPage account={currentAccount} />} />
          <Route path="payments/debts" element={<PaymentDebtPage />} />
          <Route path="payments/history" element={<PaymentHistoryPage isAdmin={isAdmin} />} />
          <Route path="payments/corrections" element={
            <RequireAdmin account={currentAccount}><PaymentCorrectionsPage /></RequireAdmin>
          } />
          <Route
            path="payments/statistics"
            element={<PaymentStatisticsPage />}
          />

          {/* Apartment - dữ liệu thật */}
          <Route
            path="apartments"
            element={<ApartmentList isAdmin={isAdmin} />}
          />

          <Route path="apartments/:apartmentId" element={<ApartmentDetailsPage isAdmin={isAdmin} />} />

          <Route path="account" element={<AccountPage account={currentAccount} isAdmin={isAdmin} />} />

          {/* Residents */}
          <Route path="residents" element={<ResidentsPage isAdmin={isAdmin} />} />

          <Route path="residents/:residentId" element={<ResidentDetailsPage isAdmin={isAdmin} />} />

          {/* Settings - chỉ Ban quản trị */}
          <Route
            path="settings"
            element={
              <RequireAdmin account={currentAccount}>
                <BuildingSettingsPage />
              </RequireAdmin>
            }
          />

          <Route
            path="settings/apartments"
            element={<RequireAdmin account={currentAccount}><ApartmentList key="setup" manage /></RequireAdmin>}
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
