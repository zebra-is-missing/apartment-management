import { useState } from "react";
import ModalDialog from "../../../components/ui/ModalDialog";
import { apartmentApi } from "../api/apartmentApi";
import { residenceDate } from "../apartmentOverview";
import { Feedback } from "../../payment/components/WorkspaceControls";
import useRemote from "../../payment/hooks/useRemote";

const getVehicles = ({ id }, options) => apartmentApi.getVehicles(id, options);
const types = { MOTORBIKE: "Xe máy", CAR: "Ô tô" };

function VehicleRegistrationForm({ apartmentId, registry, onDismiss, onRegistered }) {
  const [type, setType] = useState("MOTORBIKE");
  const [alreadyCounted, setAlreadyCounted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const today = residenceDate();
  const unlistedCount = type === "MOTORBIKE" ? registry.unlistedMotorbikes : registry.unlistedCars;

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    setSaving(true);
    try {
      const vehicle = await apartmentApi.registerVehicle(apartmentId, {
        type,
        plateNumber: fields.get("plateNumber").trim(),
        model: fields.get("model").trim() || null,
        registeredOn: fields.get("registeredOn"),
        alreadyCounted,
      });
      onRegistered(vehicle);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalDialog title="Đăng ký xe" busy={saving} onDismiss={onDismiss} footer={<>
      <button type="button" className="btn btn-secondary" onClick={onDismiss} disabled={saving}>Đóng</button>
      <button type="submit" form="vehicle-registration" className="btn btn-primary" disabled={saving}>
        {saving ? "Đang lưu…" : "Đăng ký"}
      </button>
    </>}>
      <form id="vehicle-registration" className="dialog-fields" onSubmit={submit}>
        <label className="workspace-field">Loại xe
          <select value={type} disabled={saving} onChange={(event) => {
            setType(event.target.value);
            setAlreadyCounted(false);
          }}>
            {Object.entries(types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="workspace-field">Biển số
          <input name="plateNumber" required maxLength={30} disabled={saving} />
        </label>
        <label className="workspace-field">Dòng xe (không bắt buộc)
          <input name="model" maxLength={80} disabled={saving} />
        </label>
        <label className="workspace-field">Ngày đăng ký
          <input name="registeredOn" type="date" required defaultValue={today} max={today} disabled={saving} />
        </label>
        {unlistedCount > 0 && (
          <label className="dialog-checkbox">
            <input type="checkbox" checked={alreadyCounted} disabled={saving}
              onChange={(event) => setAlreadyCounted(event.target.checked)} />
            <span>Xe đã được tính trong số lượng hiện có ({unlistedCount} xe chưa có biển số).</span>
          </label>
        )}
        <Feedback error={error} />
      </form>
    </ModalDialog>
  );
}

export default function ApartmentVehicles({ apartmentId }) {
  const registry = useRemote(getVehicles, { id: apartmentId });
  const [registering, setRegistering] = useState(false);
  const [success, setSuccess] = useState("");
  const vehicles = (registry.data?.vehicles ?? []).filter((vehicle) => !vehicle.cancelledOn);

  function registered(vehicle) {
    setRegistering(false);
    setSuccess(`Đã đăng ký xe biển số ${vehicle.plateNumber}.`);
    registry.reload();
  }

  return (
    <section className="surface" id="dang-ky-xe" aria-labelledby="apartment-vehicles-title">
      <div className="surface-heading">
        <h3 id="apartment-vehicles-title">Xe của căn hộ</h3>
        <button type="button" className="btn btn-primary"
          disabled={!registry.data || Boolean(registry.error) || registry.refreshing}
          onClick={() => { setSuccess(""); setRegistering(true); }}>
          Đăng ký xe
        </button>
      </div>
      <div className="apartment-vehicle-facts">
        <Feedback success={success} error={registry.error} retry={registry.reload} />
        {registry.loading && <p className="muted-text" role="status">Đang tải thông tin xe…</p>}
        {registry.data && (vehicles.length ? (
          <div className="table-responsive">
            <table className="data-table" aria-labelledby="apartment-vehicles-title">
              <thead><tr><th>Loại xe</th><th>Dòng xe</th><th>Biển số</th></tr></thead>
              <tbody>{vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td>{types[vehicle.type] ?? vehicle.type}</td>
                  <td>{vehicle.model || "—"}</td>
                  <td>{vehicle.plateNumber}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="muted-text">Chưa có xe đăng ký.</p>)}
      </div>
      {registering && <VehicleRegistrationForm apartmentId={apartmentId} registry={registry.data}
        onDismiss={() => setRegistering(false)} onRegistered={registered} />}
    </section>
  );
}
