import { useState } from "react";
import ModalDialog from "../../../components/ui/ModalDialog";
import { workspaceApi } from "../../payment/api/workspaceApi";
import "./FeeNoticeDialog.css";

export default function FeeNoticeDialog({ apartments, initialApartment, initialPeriod, onDismiss }) {
  const [apartmentId, setApartmentId] = useState(initialApartment);
  const [period, setPeriod] = useState(initialPeriod);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function prepare(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const rows = await workspaceApi.obligations(apartmentId ? { apartmentId, period } : { period });
      const byApartment = new Map();
      for (const row of rows) {
        if (row.requirement !== "MANDATORY") continue;
        if (!byApartment.has(row.apartmentId)) {
          byApartment.set(row.apartmentId, { apartmentNumber: row.apartmentNumber, rows: [] });
        }
        byApartment.get(row.apartmentId).rows.push(row);
      }
      const result = [...byApartment.values()].sort((a, b) =>
        a.apartmentNumber.localeCompare(b.apartmentNumber, "vi", { numeric: true }));
      if (!result.length) {
        setError("Không có khoản phí bắt buộc trong kỳ và phạm vi đã chọn.");
        return;
      }
      const { downloadFeeNotice } = await import("./downloadFeeNotice");
      await downloadFeeNotice(result, period);
      onDismiss();
    } catch (err) {
      setError(err.message || "Không thể tải PDF thông báo thu phí.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalDialog title="Tải PDF thông báo thu phí" busy={busy} onDismiss={onDismiss}>
        <form className="fee-notice-form" onSubmit={prepare}>
          <label className="workspace-field">Kỳ thu
            <input type="month" value={period} onChange={(event) => setPeriod(event.target.value)} required disabled={busy} />
          </label>
          <label className="workspace-field">Căn hộ
            <select value={apartmentId} onChange={(event) => setApartmentId(event.target.value)} disabled={busy}>
              <option value="">Tất cả căn hộ có khoản phí trong kỳ</option>
              {apartmentId && !apartments.some((apartment) => String(apartment.apartmentId) === apartmentId) &&
                <option value={apartmentId}>Căn hộ #{apartmentId}</option>}
              {apartments.map((apartment) => <option key={apartment.apartmentId} value={apartment.apartmentId}>
                {apartment.apartmentNumber}
              </option>)}
            </select>
          </label>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Đang tạo PDF…" : "Tải PDF"}</button>
        </form>
    </ModalDialog>
  );
}
