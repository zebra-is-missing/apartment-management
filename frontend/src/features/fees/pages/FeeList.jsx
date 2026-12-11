import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useRemote from "../../payment/hooks/useRemote";
import FeeForm from "../components/FeeForm";
import { categories, calculations, feeStatuses, feeUnitPrices, period, date, errorText } from "../feeUi";
import { closeFee, createFee, getAllFees, extendFund } from "../services/feeApi";
import "../fees.css";
import BulkUtilityFeeForm from "../components/BulkUtilityFeeForm";

import {
  getFeesByFeeId
} from "../services/apartmentFeeApi";

const loadFees = (_, options) => getAllFees(options);
const utilityCodes = [
  "ELECTRICITY",
  "WATER",
  "INTERNET",
];
export default function FeeList({ isAdmin = false }) {
  const { data: fees = [], loading, refreshing, error: loadError, reload } = useRemote(loadFees);
  const [showForm, setShowForm] = useState(false);
  const [closing, setClosing] = useState(null);
  const [error, setError] = useState("");
  const [bulkForm, setBulkForm] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [success, setSuccess] = useState("");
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
    const prompt = fee.feeCode === "DONATION" ? `Đóng quỹ "${fee.feeName}"? Không nhận đóng góp mới.` : `Ngừng mở đợt "${fee.feeName}"? Các khoản nợ đã lập vẫn phải thanh toán.`;
    if (!window.confirm(prompt)) return;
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
  async function extend(fee) {
    const until = window.prompt(`Gia hạn quỹ "${fee.feeName}". Nhập ngày kết thúc mới (YYYY-MM-DD):`, fee.openUntil || "");
    if (!until) return;
    setClosing(fee.feeId); setError("");
    try { await extendFund(fee.feeId, until); reload(); }
    catch (err) { setError(errorText(err)); }
    finally { setClosing(null); }
  }
  async function openBulkForm(fee) {
    setBulkLoading(true);
    setError("");
    setSuccess("");

    try {
      const rows = await getFeesByFeeId(fee.feeId);

      setBulkForm({
        fee,
        rows,
      });

    } catch (err) {
      setError(errorText(err));
    } finally {
      setBulkLoading(false);
    }
  }

  function handleBulkSaved(result) {
    setBulkForm(null);

    setSuccess(
      `Đã cập nhật thành công ${result.updatedCount} khoản thu.`
    );

    reload();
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
      {isAdmin && bulkForm && (
        <BulkUtilityFeeForm
          key={bulkForm.fee.feeId}
          fee={bulkForm.fee}
          rows={bulkForm.rows}
          onSaved={handleBulkSaved}
          onCancel={() => setBulkForm(null)}
        />
      )}

      {success && (
        <p className="state-box" role="status">
          {success}
        </p>
      )}
      {(error || loadError) && <p className="state-box fee-error" role="alert">{error || loadError}</p>}
      {loading && <p className="state-box" role="status">Đang tải danh sách loại phí…</p>}
      {refreshing && <p role="status">Đang cập nhật danh sách…</p>}
      {!loading && (!loadError || fees.length > 0) && (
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
                      {isAdmin && (
                        <td>
                          <div className="fee-actions fee-row-actions">

                            {utilityCodes.includes(fee.feeCode) && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                aria-haspopup="dialog"
                                disabled={bulkLoading || closing !== null}
                                onClick={() => openBulkForm(fee)}
                              >
                                {bulkLoading
                                  ? "Đang tải..."
                                  : "Nhập hóa đơn"}
                              </button>
                            )}

                            {fee.feeCode === "DONATION" && (
                              <button type="button" className="btn btn-secondary btn-sm" disabled={closing !== null || bulkLoading} onClick={() => extend(fee)}>Gia hạn quỹ</button>
                            )}
                            {canClose && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={closing !== null || bulkLoading}
                                onClick={() => close(fee)}
                              >
                                {closing === fee.feeId
                                  ? "Đang xử lý…"
                                  : fee.feeCode === "DONATION" ? "Đóng quỹ" : "Ngừng mở đợt"}
                              </button>
                            )}

                          </div>
                        </td>
                      )}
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
