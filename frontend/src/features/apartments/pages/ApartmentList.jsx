
import { useEffect, useMemo, useState } from "react";
import { apartmentApi } from "../api/apartmentApi";

import PaymentIcon from "../../payment/components/PaymentIcon";
import { Metric } from "../../payment/components/DashboardUI";

const emptyForm = {
  apartmentNumber: "",
  floor: "",
  area: "",
  apartmentType: "",
};

const formatArea = (value) =>
  `${Number(value || 0).toLocaleString("vi-VN")} m²`;

export default function ApartmentList({ isAdmin = false }) {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [floorFilter, setFloorFilter] = useState("");

  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadApartments() {
    setLoading(true);
    setError("");

    try {
      const data = await apartmentApi.getAll();

      setApartments(
        Array.isArray(data) ? data : data?.content ?? []
      );
    } catch (err) {
      setError(err.message || "Không thể tải danh sách căn hộ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApartments();
  }, []);

  const floors = useMemo(
    () =>
      [...new Set(apartments.map((a) => a.floor))]
        .filter((v) => v !== null && v !== undefined)
        .sort((a, b) => a - b),
    [apartments]
  );

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return apartments.filter((a) => {
      const matchSearch =
        String(a.apartmentNumber ?? "")
          .toLowerCase()
          .includes(keyword) ||
        String(a.apartmentType ?? "")
          .toLowerCase()
          .includes(keyword);

      const matchFloor =
        !floorFilter || String(a.floor) === floorFilter;

      return matchSearch && matchFloor;
    });
  }, [apartments, search, floorFilter]);

  const totalArea = apartments.reduce(
    (sum, a) => sum + Number(a.area || 0),
    0
  );

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setFormOpen(true);
  }

  function openEdit(apartment) {
    setEditing(apartment);
    setForm({
      apartmentNumber: apartment.apartmentNumber ?? "",
      floor: apartment.floor ?? "",
      area: apartment.area ?? "",
      apartmentType: apartment.apartmentType ?? "",
    });
    setDetail(null);
    setError("");
    setSuccess("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      apartmentNumber: form.apartmentNumber.trim(),
      floor: Number(form.floor),
      area: Number(form.area),
      apartmentType: form.apartmentType.trim(),
    };

    if (
      !payload.apartmentNumber ||
      !payload.apartmentType ||
      !Number.isInteger(payload.floor) ||
      payload.floor < 0 ||
      !Number.isFinite(payload.area) ||
      payload.area <= 0
    ) {
      setError("Vui lòng nhập thông tin căn hộ hợp lệ.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editing) {
        await apartmentApi.update(editing.id, payload);
      } else {
        await apartmentApi.create(payload);
      }

      setFormOpen(false);
      setSuccess(
        editing
          ? "Cập nhật căn hộ thành công."
          : "Thêm căn hộ thành công."
      );

      await loadApartments();
    } catch (err) {
      setError(err.message || "Không thể lưu căn hộ.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(apartment) {
    if (
      !window.confirm(
        `Bạn chắc chắn muốn xóa căn hộ ${apartment.apartmentNumber}?`
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await apartmentApi.remove(apartment.id);
      setDetail(null);
      setSuccess("Xóa căn hộ thành công.");
      await loadApartments();
    } catch (err) {
      setError(err.message || "Không thể xóa căn hộ.");
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">QUẢN LÝ · CĂN HỘ</div>
          <h2>{isAdmin ? "Quản lý căn hộ" : "Danh sách căn hộ"}</h2>
          <p className="muted-text">
            {isAdmin
              ? "Quản lý thông tin và danh sách căn hộ BlueMoon."
              : "Tra cứu thông tin và danh sách căn hộ BlueMoon (chế độ chỉ xem)."}
          </p>
        </div>

        {isAdmin && (
          <button
            className="btn btn-primary"
            onClick={openCreate}
          >
            + Thêm căn hộ
          </button>
        )}
      </div>

      {!isAdmin && (
        <div className="mock-notice" role="status">
          <span className="badge badge-voluntary">Chỉ xem</span>
          Tài khoản Người thu tiền chỉ có quyền xem danh sách và chi tiết căn hộ, không được thêm, sửa hoặc xóa dữ liệu.
        </div>
      )}

      <div className="metric-grid">
        <Metric
          label="Tổng căn hộ"
          value={apartments.length}
          money={false}
          hint="Dữ liệu thực tế"
          icon="building"
        />

        <Metric
          label="Số tầng"
          value={floors.length}
          money={false}
          hint="Tầng có căn hộ"
          tone="purple"
          icon="building"
        />

        <Metric
          label="Tổng diện tích"
          value={totalArea}
          money={false}
          hint="Đơn vị: m²"
          tone="blue"
          icon="chart"
        />

        <Metric
          label="Kết quả tìm kiếm"
          value={filtered.length}
          money={false}
          hint="Căn hộ phù hợp"
          tone="amber"
          icon="search"
        />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          {!formOpen && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={loadApartments}
            >
              Thử lại
            </button>
          )}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <section className="surface">
        <div className="inline-filters">
          <label className="search-control">
            <PaymentIcon name="search" />
            <input
              aria-label="Tìm căn hộ"
              placeholder="Tìm theo số căn hộ hoặc loại căn hộ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <select
            aria-label="Lọc theo tầng"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
          >
            <option value="">Tất cả tầng</option>
            {floors.map((floor) => (
              <option key={floor} value={floor}>
                Tầng {floor}
              </option>
            ))}
          </select>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Căn hộ</th>
                <th>Tầng</th>
                <th>Diện tích</th>
                <th>Loại căn hộ</th>
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((apartment) => (
                <tr key={apartment.id}>
                  <td>
                    <div className="identity">
                      <span className="fee-icon tone-purple">
                        <PaymentIcon name="building" />
                      </span>
                      <div>
                        <strong>
                          {apartment.apartmentNumber}
                        </strong>
                        <small>ID: {apartment.id}</small>
                      </div>
                    </div>
                  </td>

                  <td>Tầng {apartment.floor}</td>
                  <td>{formatArea(apartment.area)}</td>
                  <td>{apartment.apartmentType}</td>

                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                      }}
                    >
                      <button
                        className="icon-btn"
                        title="Xem chi tiết"
                        aria-label="Xem chi tiết"
                        onClick={() => setDetail(apartment)}
                      >
                        <PaymentIcon name="eye" />
                      </button>

                      {isAdmin && (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEdit(apartment)}
                          >
                            Sửa
                          </button>

                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDelete(apartment)}
                          >
                            Xóa
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!loading && filtered.length === 0 && (
            <div className="state-box">
              Không có căn hộ phù hợp.
            </div>
          )}

          {loading && (
            <div className="state-box">
              Đang tải danh sách căn hộ...
            </div>
          )}
        </div>

        <div className="table-pagination">
          Hiển thị {filtered.length} / {apartments.length} căn hộ
        </div>
      </section>

      {detail && (
        <div
          className="drawer-backdrop"
          onClick={() => setDetail(null)}
        >
          <section
            className="detail-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết căn hộ"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="surface-heading">
              <h3>Căn hộ {detail.apartmentNumber}</h3>
              <button
                className="icon-btn"
                onClick={() => setDetail(null)}
              >
                ×
              </button>
            </div>

            <div className="drawer-content">
              <h4>THÔNG TIN CĂN HỘ</h4>

              <div className="detail-fields">
                <p>
                  <span>Mã căn hộ</span>
                  <strong>{detail.id}</strong>
                </p>
                <p>
                  <span>Số căn hộ</span>
                  <strong>{detail.apartmentNumber}</strong>
                </p>
                <p>
                  <span>Tầng</span>
                  <strong>{detail.floor}</strong>
                </p>
                <p>
                  <span>Diện tích</span>
                  <strong>{formatArea(detail.area)}</strong>
                </p>
                <p>
                  <span>Loại căn hộ</span>
                  <strong>{detail.apartmentType}</strong>
                </p>
              </div>

              {isAdmin && (
                <button
                  className="btn btn-primary"
                  onClick={() => openEdit(detail)}
                >
                  Chỉnh sửa căn hộ
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {isAdmin && formOpen && (
        <div
          className="modal-backdrop"
          onClick={() => !saving && setFormOpen(false)}
        >
          <section
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label="Biểu mẫu căn hộ"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>
                {editing ? "Chỉnh sửa căn hộ" : "Thêm căn hộ"}
              </h3>

              <button
                className="icon-btn"
                disabled={saving}
                onClick={() => setFormOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div
                className="modal-body"
                style={{ display: "grid", gap: 16 }}
              >
                <label className="workspace-field">
                  <span>Số căn hộ</span>
                  <input
                    required
                    maxLength={20}
                    value={form.apartmentNumber}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        apartmentNumber: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="workspace-field">
                  <span>Tầng</span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.floor}
                    onChange={(e) =>
                      setForm({ ...form, floor: e.target.value })
                    }
                  />
                </label>

                <label className="workspace-field">
                  <span>Diện tích (m²)</span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.area}
                    onChange={(e) =>
                      setForm({ ...form, area: e.target.value })
                    }
                  />
                </label>

                <label className="workspace-field">
                  <span>Loại căn hộ</span>
                  <input
                    required
                    maxLength={50}
                    placeholder="Ví dụ: 2 phòng ngủ"
                    value={form.apartmentType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        apartmentType: e.target.value,
                      })
                    }
                  />
                </label>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={saving}
                    onClick={() => setFormOpen(false)}
                  >
                    Hủy
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    {saving ? "Đang lưu..." : "Lưu căn hộ"}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
