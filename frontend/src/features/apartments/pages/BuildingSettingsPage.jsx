import { Link } from "react-router-dom";

export default function BuildingSettingsPage() {
  return (
    <div className="page-container">
      <header className="page-header"><h2>Thiết lập hệ thống</h2></header>
      <section className="surface surface-heading settings-menu-item" aria-labelledby="building-settings-title">
        <div>
          <h3 id="building-settings-title">Danh mục căn hộ</h3>
          <p>Khai báo căn hộ và đính chính thông tin gốc của tòa nhà.</p>
        </div>
        <Link className="btn btn-primary" to="/settings/apartments">Mở danh mục căn hộ</Link>
      </section>
      <section className="surface surface-heading settings-menu-item" aria-labelledby="account-settings-title">
        <h3 id="account-settings-title">Nhân sự và phân quyền</h3>
        <Link className="btn btn-secondary" to="/account?tab=manage">Quản lý quyền truy cập</Link>
      </section>
    </div>
  );
}
