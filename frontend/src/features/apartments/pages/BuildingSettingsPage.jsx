import { Link } from "react-router-dom";

export default function BuildingSettingsPage() {
  return (
    <div className="page-container">
      <header className="page-header"><h2>Thiết lập hệ thống</h2></header>
      <section className="surface padded" aria-labelledby="building-settings-title">
        <h3 id="building-settings-title">Danh mục căn hộ</h3>
        <p className="muted-text">Khai báo căn hộ và đính chính thông tin gốc của tòa nhà.</p>
        <Link className="btn btn-primary" to="/settings/apartments">Mở danh mục căn hộ</Link>
      </section>
      <section className="surface padded" aria-labelledby="fee-settings-title">
        <h3 id="fee-settings-title">Loại phí</h3>
        <p className="muted-text">Quản lý các loại phí và đơn giá dùng để lập khoản thu.</p>
        <Link className="btn btn-secondary" to="/fees">Mở danh mục loại phí</Link>
      </section>
      <section className="surface padded" aria-labelledby="account-settings-title">
        <h3 id="account-settings-title">Nhân sự và phân quyền</h3>
        <Link className="btn btn-secondary" to="/account?tab=manage">Quản lý quyền truy cập</Link>
      </section>
    </div>
  );
}
