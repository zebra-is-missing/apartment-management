import { apartmentApi } from "../api/apartmentApi";
import useRemote from "../../payment/hooks/useRemote";

const getVehicles = ({ id }, options) => apartmentApi.getVehicles(id, options);
const types = { MOTORBIKE: "Xe máy", CAR: "Ô tô" };

export default function ApartmentVehicles({ apartmentId }) {
  const registry = useRemote(getVehicles, { id: apartmentId });
  if (registry.loading) return <p className="state-box" role="status">Đang tải thông tin xe…</p>;
  if (registry.error) {
    return <div className="state-box" role="alert">Chưa tải được thông tin xe.
      <button type="button" className="btn btn-secondary btn-sm" onClick={registry.reload}>Thử lại</button>
    </div>;
  }

  const vehicles = (registry.data?.vehicles ?? []).filter((vehicle) => !vehicle.cancelledOn);
  if (!vehicles.length) return <p className="apartment-vehicle-facts muted-text">Chưa có thông tin xe.</p>;

  return (
    <div className="apartment-vehicle-facts table-responsive">
      <table className="data-table" aria-label="Thông tin xe của căn hộ">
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
  );
}
