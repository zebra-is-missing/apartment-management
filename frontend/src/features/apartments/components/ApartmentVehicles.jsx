import { useRef, useState } from "react";
import ModalDialog from "../../../components/ui/ModalDialog";
import { apartmentApi } from "../api/apartmentApi";
import { residenceDate } from "../apartmentOverview";
import useRemote from "../../payment/hooks/useRemote";
import { formatCurrency } from "../../payment/utils/formatters";

const getVehicles = ({ id }, options) => apartmentApi.getVehicles(id, options);
const getParkingPreview = ({ id, type, alreadyCounted, editing }, options) =>
  editing ? Promise.resolve(null) : apartmentApi.previewVehicleParking(id, { type, alreadyCounted }, options);
const parkingMessages = {
  PLATE_ONLY: "Bổ sung biển số cho xe đã được tính trong hồ sơ.",
  FIRST_CHARGE: "Hệ thống sẽ lập khoản phải thu cho xe mới ngay trong kỳ này.",
  UPDATE_UNPAID: "Cộng phí xe mới vào khoản chưa thu của cùng loại xe.",
  INITIAL_BILL: "Căn hộ chưa có hóa đơn kỳ này. Lập phí cho tất cả xe, tách riêng xe máy và ô tô.",
  NEW_CHARGE: "Hệ thống sẽ tạo khoản thu riêng cho xe mới và giữ nguyên các khoản đang chờ thu.",
  SUPPLEMENT: "Giữ nguyên khoản đã thu và lập khoản bổ sung cho xe mới.",
};
const types = { MOTORBIKE: "Xe máy", CAR: "Ô tô" };

function newRegistrationRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function VehicleForm({ apartmentId, vehicle, unlisted, busy, error, onDismiss, onSave }) {
  const [type, setType] = useState(vehicle?.type ?? "MOTORBIKE");
  const [alreadyCounted, setAlreadyCounted] = useState(false);
  const [validation, setValidation] = useState("");
  const today = residenceDate();
  const counted = alreadyCounted && unlisted[type] > 0;
  const preview = useRemote(getParkingPreview, { id: apartmentId, type, alreadyCounted: counted, editing: !!vehicle });
  const [confirmed, setConfirmed] = useState(null);
  const quote = preview.data;
  const needsConfirmation = quote?.additionalAmount > 0;
  const canSubmit = !!vehicle || (!!quote && !preview.refreshing && !preview.error
    && (!needsConfirmation || confirmed === quote));

  async function submit(event) {
    event.preventDefault();
    if (busy || !canSubmit) return;
    const fields = new FormData(event.currentTarget);
    const plateNumber = fields.get("plateNumber").toUpperCase().replace(/[.\s-]/g, "");
    if (!/^[A-Z0-9]{5,20}$/.test(plateNumber)) {
      setValidation("Biển số phải có từ 5 đến 20 chữ cái hoặc chữ số sau khi bỏ dấu phân cách.");
      return;
    }
    setValidation("");
    const details = { plateNumber, model: fields.get("model").trim() };
    const saved = await onSave(vehicle ? details : {
      ...details,
      type,
      registeredOn: fields.get("registeredOn"),
      alreadyCounted: counted,
      confirmedParking: quote,
    });
    if (!saved && !vehicle) {
      setConfirmed(null);
      preview.reload();
    }
  }

  return (
    <ModalDialog title={vehicle ? "Chỉnh sửa biển số" : "Đăng ký phương tiện"} busy={busy} onDismiss={onDismiss}>
      <form className="auth-form apartment-vehicle-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          {!vehicle && (
            <label className="auth-field">
              Loại xe
              <select value={type} onChange={(event) => { setType(event.target.value); setAlreadyCounted(false); }}>
                {Object.entries(types).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
          )}
          <label className="auth-field">
            Biển số
            <input name="plateNumber" required maxLength={30} defaultValue={vehicle?.plateNumber} />
          </label>
          <label className="auth-field">
            Dòng xe
            <input name="model" maxLength={80} defaultValue={vehicle?.model ?? ""} />
          </label>
          {!vehicle && (
            <>
              <label className="auth-field">
                Ngày đăng ký
                <input name="registeredOn" type="date" required max={today} defaultValue={today} />
              </label>
              {unlisted[type] > 0 && (
                <label className="vehicle-legacy-option">
                  <input type="checkbox" checked={alreadyCounted} onChange={(event) => setAlreadyCounted(event.target.checked)} />
                  Bổ sung biển số cho xe đã tính phí ({unlisted[type]} xe chưa có biển)
                </label>
              )}
              {(preview.loading || preview.refreshing) && <p role="status">Đang kiểm tra phí gửi xe…</p>}
              {preview.error && <p role="alert">{preview.error} <button type="button" className="btn btn-secondary btn-sm" onClick={preview.reload}>Thử lại</button></p>}
              {quote && !preview.refreshing && !preview.error && (
                <div className="apartment-vehicle-facts">
                  <dl className="apartment-overview-facts">
                    <div><dt>Đơn giá</dt><dd>{formatCurrency(quote.rate)}/xe/tháng</dd></div>
                    <div><dt>Phí hiện tại ({quote.feePeriod})</dt><dd>{formatCurrency(quote.currentAmount)}</dd></div>
                    <div><dt>{quote.action === "INITIAL_BILL" ? "Tổng phí" : type === "CAR" ? "Phí ô tô" : "Phí xe máy"} phát sinh</dt><dd>{formatCurrency(quote.additionalAmount)}</dd></div>
                    <div><dt>Tổng phí kỳ này sau khi đăng ký</dt><dd>{formatCurrency(quote.totalAmount)}</dd></div>
                    {quote.action === "FIRST_CHARGE" && <div><dt>Dự kiến theo số xe mới</dt><dd>{formatCurrency(quote.monthlyEstimateAfter)}/tháng</dd></div>}
                  </dl>
                  <p>{parkingMessages[quote.action]}</p>
                  {needsConfirmation && (
                    <label className="vehicle-legacy-option">
                      <input type="checkbox" checked={confirmed === quote} onChange={(event) => setConfirmed(event.target.checked ? quote : null)} />
                      Tôi xác nhận khoản phải thu phát sinh {formatCurrency(quote.additionalAmount)}.
                    </label>
                  )}
                </div>
              )}
            </>
          )}
        </fieldset>
        {(validation || error) && <p role="alert" className="auth-error">{validation || error}</p>}
        <div className="apartment-section-actions">
          <button type="submit" className="btn btn-primary" disabled={busy || !canSubmit}>{busy ? "Đang lưu…" : "Lưu phương tiện"}</button>
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={onDismiss}>Hủy</button>
        </div>
      </form>
    </ModalDialog>
  );
}

export default function ApartmentVehicles({ apartmentId, onChange }) {
  const registry = useRemote(getVehicles, { id: apartmentId });
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function openDialog(mode, vehicle = null) {
    setError("");
    setMessage("");
    setDialog({ mode, vehicle, registrationRequestId: mode === "register" ? newRegistrationRequestId() : null });
  }

  async function save(fields) {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      if (dialog.mode === "cancel") {
        await apartmentApi.cancelVehicle(apartmentId, dialog.vehicle.id);
        setMessage("Đã ngừng đăng ký phương tiện.");
      } else if (dialog.mode === "edit") {
        await apartmentApi.updateVehicle(apartmentId, dialog.vehicle.id, fields);
        setMessage("Đã cập nhật phương tiện.");
      } else {
        const { parking } = await apartmentApi.registerVehicle(apartmentId, {
          ...fields,
          registrationRequestId: dialog.registrationRequestId,
        });
        const quote = parking.preview;
        const result = parking.apartmentFeeId
          ? ` ${quote.action === "UPDATE_UNPAID" ? "Đã cập nhật" : "Đã lập"} phí kỳ này, phát sinh ${formatCurrency(quote.additionalAmount)} trong kỳ ${quote.feePeriod}.`
          : ` ${parkingMessages[quote.action]}`;
        setMessage(`Đã đăng ký phương tiện.${result}`);
      }
      setDialog(null);
      registry.reload();
      onChange();
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  if (registry.loading) return <p className="state-box" role="status">Đang tải thông tin xe…</p>;
  if (registry.error) {
    return <div className="state-box" role="alert">Chưa tải được thông tin xe.
      <button type="button" className="btn btn-secondary btn-sm" onClick={registry.reload}>Thử lại</button>
    </div>;
  }

  const { vehicles, unlistedMotorbikes, unlistedCars, motorbikeCount, carCount, parkingEstimate } = registry.data;
  const unlisted = { MOTORBIKE: unlistedMotorbikes, CAR: unlistedCars };
  const dismiss = () => setDialog(null);

  return (
    <section className="surface" id="dang-ky-xe" aria-labelledby="apartment-vehicles-title">
      <div className="surface-heading">
        <h3 id="apartment-vehicles-title">Phương tiện của căn hộ</h3>
        <button type="button" className="btn btn-primary" disabled={registry.refreshing} onClick={() => openDialog("register")}>Đăng ký phương tiện</button>
      </div>
      <dl className="apartment-overview-facts">
        <div><dt>Xe máy</dt><dd>{motorbikeCount} xe</dd></div>
        <div><dt>Ô tô</dt><dd>{carCount} xe</dd></div>
        <div><dt>Phí gửi xe dự kiến</dt><dd>{formatCurrency(parkingEstimate)}/tháng</dd></div>
      </dl>
      <div className="apartment-vehicle-facts">
        <p className="muted-text">Dự kiến theo số xe đang đăng ký. Xem phí của kỳ hiện tại khi thêm xe.</p>
        {(unlistedMotorbikes > 0 || unlistedCars > 0) && (
          <p className="muted-text">Chưa có biển số trong sổ xe: {unlistedMotorbikes} xe máy, {unlistedCars} ô tô.</p>
        )}
        {message && <p className="alert alert-success" role="status">{message}</p>}
        {vehicles.length ? (
          <div className="table-responsive">
            <table className="data-table" aria-label="Thông tin xe của căn hộ">
              <thead><tr><th>Loại xe</th><th>Dòng xe</th><th>Biển số</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>{vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td>{types[vehicle.type] ?? vehicle.type}</td>
                  <td>{vehicle.model || "—"}</td>
                  <td>{vehicle.plateNumber}</td>
                  <td><span className={`badge ${vehicle.cancelledOn ? "badge-unpaid" : "badge-paid"}`}>
                    {vehicle.cancelledOn ? "Đã ngừng đăng ký" : "Đang đăng ký"}
                  </span></td>
                  <td>{!vehicle.cancelledOn && <div className="apartment-section-actions">
                    <button type="button" className="btn btn-secondary btn-sm" disabled={registry.refreshing} onClick={() => openDialog("edit", vehicle)}>Sửa biển số</button>
                    <button type="button" className="btn btn-secondary btn-sm" disabled={registry.refreshing} onClick={() => openDialog("cancel", vehicle)}>Ngừng đăng ký</button>
                  </div>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="muted-text">Chưa có phương tiện nào được ghi biển số.</p>}
      </div>
      {dialog?.mode === "cancel" && (
        <ModalDialog title="Ngừng đăng ký phương tiện" busy={busy} onDismiss={dismiss} footer={
          <div className="apartment-section-actions">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={dismiss}>Hủy</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save()}>Xác nhận ngừng đăng ký</button>
          </div>
        }>
          <p>Ngừng đăng ký xe biển số <strong>{dialog.vehicle.plateNumber}</strong>? Xe vẫn được lưu trong lịch sử và mức phí dự kiến sẽ giảm.</p>
          {error && <p role="alert" className="auth-error">{error}</p>}
        </ModalDialog>
      )}
      {dialog && dialog.mode !== "cancel" && (
        <VehicleForm apartmentId={apartmentId} vehicle={dialog.vehicle} unlisted={unlisted} busy={busy} error={error} onDismiss={dismiss} onSave={save} />
      )}
    </section>
  );
}
