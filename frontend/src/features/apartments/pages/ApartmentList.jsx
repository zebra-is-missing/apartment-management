
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apartmentApi } from "../api/apartmentApi";
import { apartmentPath } from "../apartmentPaths";
import { loadDebtByApartment, loadOccupancy, residenceDate } from "../apartmentOverview";
import { loadApartmentDirectory } from "../apartmentDirectory";
import { apartmentWorkbook } from "../apartmentWorkbook";
import useRemote from "../../payment/hooks/useRemote";
import { formatCurrency } from "../../payment/utils/formatters";
import { downloadWorkbook } from "../../payment/utils/xlsx";
import ModalDialog from "../../../components/ui/ModalDialog";

import PaymentIcon from "../../payment/components/PaymentIcon";
import { Metric } from "../../payment/components/DashboardUI";

async function fetchApartments() {
  const data = await apartmentApi.getAll();
  return Array.isArray(data) ? data : data?.content ?? [];
}

const emptyForm = {
  apartmentNumber: "",
  floor: "",
  area: "",
  apartmentType: "",
  motorbikeCount: 0,
  carCount: 0,
};

const vehicleFields = [
  { name: "motorbikeCount", label: "Số xe máy đăng ký" },
  { name: "carCount", label: "Số ô tô đăng ký" },
];
const maxVehicleCount = 2147483647;

const formatArea = (value) =>
  `${Number(value || 0).toLocaleString("vi-VN")} m²`;

export default function ApartmentList({ isAdmin = false, manage = false }) {
  const occupancy = useRemote(loadOccupancy, { enabled: !manage });
  const balances = useRemote(loadDebtByApartment, { enabled: !manage });
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportError, setExportError] = useState("");

  const [search, setSearch] = useState("");
  const [floorFilter, setFloorFilter] = useState("");

  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadApartments() {
    setLoading(true);
    setError("");

    try {
      setApartments(await fetchApartments());
    } catch (err) {
      setError(err.message || "Không thể tải danh sách căn hộ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    fetchApartments()
      .then((list) => { if (!ignore) setApartments(list); })
      .catch((err) => { if (!ignore) setError(err.message || "Không thể tải danh sách căn hộ."); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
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

  async function exportDirectory(event) {
    event.preventDefault();
    if (exporting) return;
    const fields = new FormData(event.currentTarget);
    const from = fields.get("from");
    const to = fields.get("to");
    if ((from || to) && (!from || !to || from > to || to > residenceDate())) {
      setExportError("Chọn đủ hai ngày hợp lệ. Ngày kết thúc phải từ ngày bắt đầu đến hôm nay.");
      return;
    }
    setExporting(true);
    setExportError("");
    try {
      const directory = await loadApartmentDirectory();
      const period = from ? `${from}_${to}` : directory.asOf;
      downloadWorkbook(`danh-sach-can-ho-${period}.xlsx`, apartmentWorkbook(directory, { from, to }));
      setExportOpen(false);
    } catch (err) {
      setExportError(err.message || "Không thể xuất danh sách căn hộ.");
    } finally {
      setExporting(false);
    }
  }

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
      motorbikeCount: apartment.motorbikeCount ?? 0,
      carCount: apartment.carCount ?? 0,
    });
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
      motorbikeCount: Number(form.motorbikeCount),
      carCount: Number(form.carCount),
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

    if (vehicleFields.some(({ name }) => (
      form[name] === "" ||
      !Number.isInteger(payload[name]) ||
      payload[name] < 0 ||
      payload[name] > maxVehicleCount
    ))) {
      setError("Số xe đăng ký phải là số nguyên không âm trong giới hạn cho phép.");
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
          {manage && <Link to="/settings">← Thiết lập hệ thống</Link>}
          <h2>{manage ? "Danh mục căn hộ" : "Căn hộ"}</h2>
          {manage && <p className="muted-text">Chỉ xóa căn hộ nhập nhầm chưa có lịch sử cư trú, đăng ký xe hoặc thu phí.</p>}
        </div>

        {manage && (
          <button
            className="btn btn-primary"
            onClick={openCreate}
          >
            + Thêm căn hộ
          </button>
        )}
        {!manage && isAdmin && (
          <button type="button" className="btn btn-secondary" aria-haspopup="dialog" onClick={() => {
            setExportError("");
            setExportOpen(true);
          }}>
            Xuất Excel danh sách chi tiết
          </button>
        )}
      </div>

      {exportOpen && (
        <ModalDialog title="Xuất hồ sơ căn hộ" busy={exporting} onDismiss={() => setExportOpen(false)}>
          <form className="workspace-filters" onSubmit={exportDirectory}>
            <p className="muted-text">Bỏ trống hai ngày để xuất toàn bộ. Khi chọn khoảng ngày, số người và chủ hộ được tính tại ngày kết thúc.</p>
            <label className="workspace-field">Từ ngày<input type="date" name="from" max={residenceDate()} disabled={exporting} /></label>
            <label className="workspace-field">Đến ngày<input type="date" name="to" max={residenceDate()} disabled={exporting} /></label>
            {exportError && <div className="alert alert-error" role="alert">{exportError}</div>}
            <button type="submit" className="btn btn-primary" disabled={exporting}>
              {exporting ? "Đang xuất hồ sơ…" : "Tải Excel"}
            </button>
          </form>
        </ModalDialog>
      )}

      {!manage && (occupancy.error || balances.error) && (
        <div className="alert alert-error" role="alert">
          <span>Chưa tải được {occupancy.error ? "tình trạng cư trú" : ""}{occupancy.error && balances.error ? " và " : ""}{balances.error ? "công nợ" : ""}.</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
            if (occupancy.error) occupancy.reload();
            if (balances.error) balances.reload();
          }}>Thử lại</button>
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

      {error && !formOpen && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button className="btn btn-secondary btn-sm" onClick={loadApartments}>Thử lại</button>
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
                {manage ? <th>Loại căn hộ</th> : <><th>Đang cư trú</th><th>Còn phải thu</th></>}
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
                        <Link className="apartment-record-link" to={apartmentPath(apartment.id)}>
                          {apartment.apartmentNumber}
                        </Link>
                        <small>ID: {apartment.id}</small>
                      </div>
                    </div>
                  </td>

                  <td>Tầng {apartment.floor}</td>
                  <td>{formatArea(apartment.area)}</td>
                  {manage ? <td>{apartment.apartmentType}</td> : (
                    <>
                      <td>{occupancy.data?.has(String(apartment.id))
                        ? `${occupancy.data.get(String(apartment.id)).size} người`
                        : occupancy.loading ? "Đang tải…" : "Chưa có thông tin"}</td>
                      <td>{balances.data
                        ? formatCurrency(balances.data.get(String(apartment.id))?.outstanding ?? 0)
                        : balances.loading ? "Đang tải…" : "—"}</td>
                    </>
                  )}

                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                      }}
                    >
                      <Link
                        className="icon-btn"
                        title="Xem chi tiết"
                        aria-label={`Xem căn hộ ${apartment.apartmentNumber}`}
                        to={apartmentPath(apartment.id)}
                      >
                        <PaymentIcon name="eye" />
                      </Link>

                      {manage && (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEdit(apartment)}
                          >
                            Sửa
                          </button>

                          <button
                            className="btn btn-danger btn-sm"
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

      {manage && formOpen && (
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

                {vehicleFields.map(({ name, label }) => (
                  <label className="workspace-field" key={name}>
                    <span>{label}</span>
                    <input
                      required
                      type="number"
                      min="0"
                      max={maxVehicleCount}
                      step="1"
                      value={form[name]}
                      onChange={(event) => setForm({ ...form, [name]: event.target.value })}
                    />
                  </label>
                ))}

                {error && <div className="alert alert-error" role="alert">{error}</div>}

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
