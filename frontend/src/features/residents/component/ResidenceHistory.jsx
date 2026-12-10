import { useState } from "react";
import { Link } from "react-router-dom";
import { apartmentApi } from "../../apartments/api/apartmentApi";
import { apartmentPath } from "../../apartments/apartmentPaths";
import useRemote from "../../payment/hooks/useRemote";
import { formatDate } from "../../payment/utils/formatters";
import { residentApi } from "../api/residentApi";

const labels = {
  BIRTH: "Sinh",
  DEATH: "Mất",
  MOVE_IN: "Chuyển đến",
  MOVE_OUT: "Chuyển đi",
  HOUSEHOLD_SPLIT: "Tách hộ",
};

const getEvents = ({ id, isAdmin }, options) => isAdmin ? residentApi.listResidenceEvents(id, options) : Promise.resolve([]);
const getApartments = ({ needed }, options) => needed ? apartmentApi.getAll(options) : Promise.resolve([]);

export default function ResidenceHistory({ residentId, stays, currentLinkId, isAdmin, deceased, onSaved }) {
  const [type, setType] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const needsApartment = type === "MOVE_IN" || type === "HOUSEHOLD_SPLIT";
  const events = useRemote(getEvents, { id: residentId, isAdmin });
  const apartments = useRemote(getApartments, { needed: needsApartment });
  const recordedEvents = events.data ?? [];
  const splitLinks = new Set(recordedEvents.filter((item) => item.type === "HOUSEHOLD_SPLIT").map((item) => item.linkId));
  const rows = [
    ...stays
      .filter((stay) => stay.linkId !== currentLinkId || stay.moveOutDate || splitLinks.has(stay.linkId))
      .map((stay) => ({
        ...stay,
        key: `stay-${stay.linkId}`,
        date: stay.moveInDate,
        label: splitLinks.has(stay.linkId) ? labels.HOUSEHOLD_SPLIT : "Đợt cư trú",
      })),
    ...recordedEvents.filter((item) => item.type === "BIRTH" || item.type === "DEATH").map((item) => ({
      key: item.type,
      date: item.date,
      label: labels[item.type],
    })),
  ].sort((left, right) => (right.date ?? "").localeCompare(left.date ?? ""));

  async function save(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setSaving(true);
    setSaveError("");
    try {
      await residentApi.recordResidenceEvent(residentId, {
        type,
        date: fields.get("date"),
        apartmentId: needsApartment ? Number(fields.get("apartmentId")) : null,
        isHeadOfHousehold: fields.has("isHeadOfHousehold"),
        relationshipToHead: fields.get("relationshipToHead"),
      });
      setType("");
      onSaved();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface" aria-labelledby="residence-history-title">
      <div className="surface-heading">
        <h3 id="residence-history-title">Lịch sử cư trú</h3>
        {isAdmin && !type && <button type="button" className="btn btn-secondary" onClick={() => setType("BIRTH")}>
          Ghi nhận biến động
        </button>}
      </div>
      {isAdmin && events.loading && <p className="state-box" role="status">Đang tải biến động cư trú…</p>}
      {isAdmin && events.error && <div className="state-box" role="alert">
        {events.error} <button type="button" className="btn btn-secondary btn-sm" onClick={events.reload}>Thử lại</button>
      </div>}
      {rows.length === 0 && (!isAdmin || events.data) && <p className="state-box">Chưa có lịch sử cư trú.</p>}
      {rows.length > 0 && <div className="table-responsive">
        <table className="data-table">
          <thead><tr><th>Loại</th><th>Căn hộ</th><th>Thời gian</th><th>Quan hệ với chủ hộ</th></tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.key}>
              <td>{row.label}</td>
              <td>{row.apartmentId ? <Link to={apartmentPath(row.apartmentId)}>
                {row.apartmentNumber ?? `#${row.apartmentId}`}
              </Link> : "—"}</td>
              <td>{row.apartmentId ? <>
                {row.linkId !== currentLinkId && <div>Vào ở {formatDate(row.date)}</div>}
                {row.linkId === currentLinkId && splitLinks.has(row.linkId) && <div>{formatDate(row.date)}</div>}
                {row.moveOutDate && <div>Kết thúc {formatDate(row.moveOutDate)}</div>}
              </> : formatDate(row.date)}</td>
              <td>{row.isHeadOfHousehold ? "Chủ hộ" : row.relationshipToHead || "—"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>}
      {isAdmin && type && <div className="padded">
        <form className="auth-form" onSubmit={save}>
          <label className="auth-field">
            Loại biến động
            <select value={type} disabled={saving} onChange={(event) => { setType(event.target.value); setSaveError(""); }}>
              {Object.entries(labels).filter(([key]) => !deceased || key === "BIRTH")
                .map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="auth-field">
            Ngày có hiệu lực
            <input type="date" name="date" required disabled={saving} />
          </label>
          {needsApartment && <label className="auth-field">
            Căn hộ đến
            <select name="apartmentId" required disabled={saving || !apartments.data}>
              <option value="">{apartments.loading ? "Đang tải căn hộ…" : "Chọn căn hộ"}</option>
              {(apartments.data ?? []).map((apartment) => (
                <option key={apartment.id} value={apartment.id}>{apartment.apartmentNumber}</option>
              ))}
            </select>
          </label>}
          {type === "MOVE_IN" && <>
            <label><input type="checkbox" name="isHeadOfHousehold" disabled={saving} /> Là chủ hộ</label>
            <label className="auth-field">
              Quan hệ với chủ hộ
              <input name="relationshipToHead" maxLength={50} disabled={saving} />
            </label>
          </>}
          {needsApartment && apartments.error && <p role="alert" className="auth-error">
            {apartments.error} <button type="button" className="btn btn-secondary btn-sm" onClick={apartments.reload}>Thử lại</button>
          </p>}
          {saveError && <p role="alert" className="auth-error">{saveError}</p>}
          <div>
            <button className="btn btn-primary" disabled={saving || (needsApartment && !apartments.data)}>Lưu biến động</button>
            <button type="button" className="btn btn-secondary" disabled={saving}
              onClick={() => { setType(""); setSaveError(""); }}>Hủy</button>
          </div>
        </form>
      </div>}
    </section>
  );
}
