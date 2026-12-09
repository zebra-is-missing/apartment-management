import { useState } from "react";
import { collectionError } from "../services/feeCollectionApi";

const normalize = (s) => String(s).trim().toLocaleLowerCase("vi");
const money = (n) => Number(n).toLocaleString("vi-VN");
const validAmount = (n) => Number.isSafeInteger(Number(n)) && Number(n) > 0 && Number(n) <= 9999999999;
export default function ApartmentFeeForm({ apartments, onSubmit, onCancel }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("MANDATORY");
  const [feeType, setFeeType] = useState("SERVICE");
  const [price, setPrice] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const exact = apartments.filter(a => normalize(a.apartmentNumber) === normalize(query));
  const selected = apartments.find(a => a.id === selectedId && normalize(a.apartmentNumber) === normalize(query))
    ?? (exact.length === 1 ? exact[0] : null);
  const matches = apartments.filter(a => normalize(a.apartmentNumber).includes(normalize(query)));
  const mandatory = category === "MANDATORY";
  const total = mandatory
    ? Math.round(Number(selected?.area ?? 0) * Number(price))
    : Number(amount);
  const allowed = selected && (mandatory ? validAmount(price) && Number(selected.area) > 0 : validAmount(amount))
    && Number.isSafeInteger(total) && total > 0 && total <= 9999999999;

  function choose(a) {
    setSelectedId(a.id); setQuery(a.apartmentNumber); setOpen(false);
  }

  async function submit(e) {
    e.preventDefault();
    if (!allowed || saving) return;
    setError(""); setSaving(true);
    try {
      await onSubmit({
        apartmentId: selected.id, category,
        ...(mandatory ? { feeType, unitPrice: Number(price) } : { amount: Number(amount) }),
        description: description.trim(),
      });
    } catch (err) { setError(collectionError(err)); }
    finally { setSaving(false); }
  }

  return (
    <form className="fc-form" onSubmit={submit}>
      <h2>Thêm khoản thu</h2>
      <div className="fc-field fc-picker" onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}>
        <label htmlFor="fc-apartment">Căn hộ</label>
        <input id="fc-apartment" autoComplete="off" placeholder="Nhập tên hoặc mã căn hộ"
          value={query} onFocus={() => setOpen(true)}
          onChange={e => { setQuery(e.target.value); setSelectedId(null); setOpen(true); }}
          onKeyDown={e => { if (e.key === "Escape") setOpen(false); if (e.key === "ArrowDown") setOpen(true); }} />
        {open && matches.length > 0 && <div className="fc-options" aria-label="Gợi ý căn hộ">
          {matches.map(a => <button key={a.id} type="button" onClick={() => choose(a)}>
            <span>{a.apartmentNumber}{exact.length > 1 ? ` (#${a.id})` : ""}</span><small>{a.area} m²</small>
          </button>)}
        </div>}
        {query.trim() && matches.length === 0 && <small className="fc-error">(Căn hộ chưa được đăng ký)</small>}
        {query.trim() && matches.length > 0 && !selected && <small>Chọn một căn hộ trong danh sách.</small>}
        {apartments.length === 0 && <small>Chưa có căn hộ. Hãy đăng ký căn hộ trước.</small>}
      </div>
      <div className="fc-field">
        <label htmlFor="fc-category">Danh mục</label>
        <select id="fc-category" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="MANDATORY">Bắt buộc</option>
          <option value="VOLUNTARY">Tự nguyện</option>
        </select>
      </div>
      {mandatory ? <>
        <div className="fc-field">
          <label htmlFor="fc-type">Loại phí</label>
          <select id="fc-type" value={feeType} onChange={e => setFeeType(e.target.value)}>
            <option value="SERVICE">Phí dịch vụ</option>
            <option value="MANAGEMENT">Phí quản lý</option>
          </select>
        </div>
        <p className="fc-summary">Căn hộ: <strong>{selected ? `${selected.area} m²` : "Chưa chọn"}</strong></p>
        <div className="fc-field">
          <label htmlFor="fc-price">Giá / 1 m² (VNĐ)</label>
          <input id="fc-price" type="number" min="1" max="9999999999" step="1" required
            value={price} onChange={e => setPrice(e.target.value)} />
        </div>
        <p className="fc-total">Tổng số tiền (VNĐ): <strong>{money(total || 0)}</strong></p>
      </> : <div className="fc-field">
        <label htmlFor="fc-amount">Số tiền (VNĐ)</label>
        <input id="fc-amount" type="number" min="1" max="9999999999" step="1" required
          value={amount} onChange={e => setAmount(e.target.value)} />
      </div>}
      <div className="fc-field">
        <label htmlFor="fc-description">Mô tả</label>
        <textarea id="fc-description" rows="3" maxLength="2000" value={description}
          onChange={e => setDescription(e.target.value)} />
      </div>
      {mandatory && <label className="fc-check"><input type="checkbox" checked readOnly disabled /> Đang thu</label>}
      {error && <p className="fc-error" role="alert">{error}</p>}
      <div className="fc-actions">
        <button type="submit" className="fc-primary" disabled={!allowed || saving}>{saving ? "Đang lưu..." : "Lưu"}</button>
        <button type="button" disabled={saving} onClick={onCancel}>Hủy</button>
      </div>
    </form>
  );
}
