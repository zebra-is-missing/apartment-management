import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useRemote from "../../payment/hooks/useRemote";
import FeeForm from "../components/FeeForm";
import { categories, calculations, feeStatuses, feeUnitPrices, period, date, errorText } from "../feeUi";
import { closeFee, createFee, getAllFees } from "../services/feeApi";
import "../fees.css";

const loadFees = (_, options) => getAllFees(options);

export default function FeeList({ isAdmin = false }) {
  const { data: fees = [], loading, error: loadError, reload } = useRemote(loadFees);
  const [showForm, setShowForm] = useState(false);
  const [closing, setClosing] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setInterval(reload, 60000);
    return () => clearInterval(timer);
  }, [reload]);

  async function save(data) {
    await createFee(data);
    setShowForm(false);
    reload();
  }

  async function close(fee) {
    if (!window.confirm(`Đóng đợt thu "${fee.feeName}"? Các khoản thu đã tạo vẫn được giữ nguyên.`)) return;
    setClosing(fee.feeId);
    setError("");
    try {
      await closeFee(fee.feeId);
      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setClosing(null);
    }
  }

  return (
    <section className="surface fee-page">
      <header className="surface-heading fee-heading">
        <h3>Danh sách loại phí</h3>
        <div className="fee-actions">
          <Link className="btn btn-secondary" to="/payments/funds">Thu quỹ</Link>
          {isAdmin && <button type="button" className="btn btn-primary" aria-haspopup="dialog" onClick={() => setShowForm(true)}>+ Tạo loại phí</button>}
        </div>
      </header>
      {isAdmin && showForm && <FeeForm onSubmit={save} onCancel={() => setShowForm(false)} />}
      {(error || loadError) && <p className="state-box fee-error" role="alert">{error || loadError}</p>}
      {loading && <p className="state-box" role="status">Đang tải danh sách loại phí…</p>}
      {!loading && !loadError && (
        fees.length === 0 ? <p className="state-box">Chưa có loại phí nào.</p> : (
          <div className="table-responsive">
            <table className="data-table fee-table">
              <thead>
                <tr><th>ID</th><th>Tên loại phí</th><th>Danh mục</th><th>Cách tính</th><th className="text-right">Đơn giá</th><th>Đợt thu</th><th>Tình trạng</th>{isAdmin && <th>Thao tác</th>}</tr>
              </thead>
              <tbody>
                {fees.map((fee) => {
                  const statusLabel = feeStatuses[fee.status] ?? fee.status;
                  const canClose = isAdmin && ["OPEN", "SCHEDULED"].includes(fee.status);
                  const unitPrices = feeUnitPrices(fee);
                  return (
                    <tr key={fee.feeId}>
                      <td>{fee.feeId}</td>
                      <td>
                        {fee.feeName}
                        {fee.feeCode === "DONATION" && <small>Quỹ quyên góp</small>}
                        {!fee.feeCode && <small>Dữ liệu cũ</small>}
                        {fee.description && <small>{fee.description}</small>}
                      </td>
                      <td>{categories[fee.feeCategory] ?? fee.feeCategory ?? "—"}</td>
                      <td>{calculations[fee.calculationType] ?? fee.calculationType ?? "—"}</td>
                      <td className="text-right">
                        {unitPrices.length ? unitPrices.map((price) => <div key={price}>{price}</div>) : "—"}
                      </td>
                      <td>{fee.feeCode === "DONATION" ? `${date(fee.openFrom)} – ${date(fee.openUntil)}` : period(fee.feePeriod)}</td>
                      <td>
                        <span className={`fee-status ${fee.status}`}>{statusLabel}</span>
                      </td>
                      {isAdmin && <td>
                        {canClose && (
                          <button type="button" className="btn btn-danger btn-sm"
                            disabled={closing !== null} onClick={() => close(fee)}>
                            {closing === fee.feeId ? "Đang xử lý…" : "Đóng đợt thu"}
                          </button>
                        )}
                      </td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </section>
  );
}
