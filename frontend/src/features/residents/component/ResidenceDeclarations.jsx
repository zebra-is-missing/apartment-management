import { useEffect, useState } from "react";
import { residentApi } from "../api/residentApi";

const residence = "TEMPORARY_RESIDENCE";
const absence = "TEMPORARY_ABSENCE";
const labels = { [residence]: "Tạm trú", [absence]: "Tạm vắng" };

export default function ResidenceDeclarations({ residentId, isAdmin }) {
  const [records, setRecords] = useState([]);
  const [editing, setEditing] = useState(null);
  const [type, setType] = useState(residence);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    residentApi.listDeclarations(residentId)
      .then((items) => { if (!ignore) setRecords(items); })
      .catch((err) => { if (!ignore) setError(err.message); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [residentId]);

  function openForm(record = {}) {
    setError("");
    setEditing(record);
    setType(record.type ?? residence);
  }

  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setSaving(true);
    try {
      const item = await residentApi.saveDeclaration(residentId, editing.id, {
        ...fields,
        endDate: fields.endDate || null,
      });
      setRecords((list) => [item, ...list.filter((record) => record.id !== item.id)]
        .sort((left, right) => right.startDate.localeCompare(left.startDate) || right.id - left.id));
      setEditing(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(record) {
    if (!window.confirm(`Xóa khai báo ${labels[record.type]?.toLowerCase()} từ ngày ${record.startDate}?`)) return;
    setSaving(true);
    setError("");
    try {
      await residentApi.removeDeclaration(residentId, record.id);
      setRecords((list) => list.filter((item) => item.id !== record.id));
      if (editing?.id === record.id) setEditing(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <h4>KHAI BÁO TẠM TRÚ, TẠM VẮNG</h4>
      {error && <p role="alert" className="auth-error">{error}</p>}
      {loading && <p role="status">Đang tải khai báo…</p>}
      {!loading && !error && records.length === 0 && <p>Chưa có khai báo.</p>}
      {records.length > 0 && (
        <ul>
          {records.map((record) => (
            <li key={record.id}>
              <strong>{labels[record.type]}</strong> · {record.startDate}
              {record.endDate ? ` đến ${record.endDate}` : " · Chưa có ngày kết thúc"}
              <div>{record.permanentAddress || record.destinationAddress}</div>
              {record.reason && <div>{record.reason}</div>}
              {isAdmin && (
                <div>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={saving}
                    onClick={() => openForm(record)}>Sửa</button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={saving}
                    onClick={() => remove(record)}>Xóa</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {isAdmin && !editing && (
        <button type="button" className="btn btn-secondary" disabled={loading || saving}
          onClick={() => openForm()}>Thêm khai báo</button>
      )}
      {isAdmin && editing && (
        <form className="auth-form" onSubmit={save} key={editing.id ?? "new"}>
          <label className="auth-field">
            Loại khai báo
            <select name="type" value={type} onChange={(event) => setType(event.target.value)}>
              <option value={residence}>Tạm trú</option>
              <option value={absence}>Tạm vắng</option>
            </select>
          </label>
          <label className="auth-field">
            Từ ngày
            <input type="date" name="startDate" required defaultValue={editing.startDate} />
          </label>
          <label className="auth-field">
            Đến ngày
            <input type="date" name="endDate" defaultValue={editing.endDate} />
          </label>
          {type === residence ? (
            <label className="auth-field" key={residence}>
              Địa chỉ thường trú
              <input name="permanentAddress" required maxLength={500} defaultValue={editing.permanentAddress} />
            </label>
          ) : (
            <label className="auth-field" key={absence}>
              Địa chỉ nơi đến
              <input name="destinationAddress" required maxLength={500} defaultValue={editing.destinationAddress} />
            </label>
          )}
          <label className="auth-field">
            Lý do
            <textarea name="reason" maxLength={1000} defaultValue={editing.reason} />
          </label>
          <div>
            <button className="btn btn-primary" disabled={saving}>Lưu khai báo</button>
            <button type="button" className="btn btn-secondary" disabled={saving}
              onClick={() => setEditing(null)}>Hủy</button>
          </div>
        </form>
      )}
    </section>
  );
}
