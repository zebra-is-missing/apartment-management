import { useCallback, useEffect, useState } from "react";
import ApartmentFeeForm from "../components/ApartmentFeeForm";
import { getCollections, getCollectionApartments, createCollection, collectFee, collectionError } from "../services/feeCollectionApi";
import "./ApartmentFeeList.css";

const methods = { AREA: "Theo diện tích căn hộ", VOLUNTARY: "Tự nguyện", FIXED: "Cố định (cũ)", PER_UNIT: "Theo đơn vị (cũ)", LEGACY: "Không rõ (cũ)" };
const money = n => Number(n).toLocaleString("vi-VN") + " đ";
const date = s => s ? s.slice(0, 19).replace("T", " ").replace(/^(\d{4})-(\d{2})-(\d{2})/, "$3/$2/$1") : "—";

export default function ApartmentFeeList() {
  const [items, setItems] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [rows, units] = await Promise.all([getCollections(), getCollectionApartments()]);
      setItems(rows); setApartments(units);
    } catch (err) { setError(collectionError(err)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save(data) {
    const created = await createCollection(data);
    setItems(prev => [created, ...prev]);
    setShowForm(false);
  }

  async function collect(item) {
    if (pending !== null || !window.confirm(`Xác nhận đã thu ${money(item.amountDue)} của ${item.apartmentNumber} bằng tiền mặt?`)) return;
    setPending(item.apartmentFeeId); setError("");
    try {
      const updated = await collectFee(item.apartmentFeeId);
      setItems(prev => prev.map(row => row.apartmentFeeId === updated.apartmentFeeId ? updated : row));
    } catch (err) { setError(collectionError(err)); }
    finally { setPending(null); }
  }

  const visible = items.filter(row => row.apartmentNumber.toLowerCase().includes(filter.trim().toLowerCase())
    && (status === "ALL" || row.paymentStatus === status));

  return (
    <section className="fc-page">
      <header className="fc-header">
        <h1>Quản lý khoản thu</h1>
        <button type="button" className="fc-primary" disabled={loading} onClick={() => setShowForm(true)}>+ Thêm khoản thu</button>
      </header>
      {showForm && <ApartmentFeeForm apartments={apartments} onSubmit={save} onCancel={() => setShowForm(false)} />}
      <div className="fc-toolbar">
        <input aria-label="Lọc theo căn hộ" placeholder="Tìm căn hộ..." value={filter} onChange={e => setFilter(e.target.value)} />
        <select aria-label="Lọc trạng thái" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="ALL">Tất cả trạng thái</option>
          <option value="UNPAID">Đang thu</option>
          <option value="PAID">Đã thu</option>
          <option value="PARTIAL">Thu một phần (cũ)</option>
        </select>
        <button onClick={load} disabled={loading}>Tải lại</button>
      </div>
      {error && <p className="fc-error" role="alert">{error}</p>}
      {loading ? <p>Đang tải...</p> : <div className="fc-table-wrap">
        <table className="fc-table">
          <thead><tr>{["ID phiếu thu","Tên loại phí","Tên căn hộ","Phương thức tính","Số tiền","Trạng thái","Thời gian tạo"].map(h => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{visible.length === 0 ? <tr><td colSpan="7">Chưa có khoản thu phù hợp.</td></tr> : visible.map(item => <tr key={item.apartmentFeeId}>
            <td>{item.apartmentFeeId}</td>
            <td>{item.feeName}{item.description && <small className="fc-desc">{item.description}</small>}</td>
            <td>{item.apartmentNumber}</td>
            <td>{methods[item.calculationMethod] ?? "Không rõ (cũ)"}</td>
            <td className="fc-money">{money(item.amountDue)}</td>
            <td>{item.paymentStatus === "UNPAID" ? <button type="button" className="fc-unpaid"
              disabled={pending !== null || Number(item.amountDue) <= 0} onClick={() => collect(item)}>
              {pending === item.apartmentFeeId ? "Đang xử lý..." : "Đang thu"}</button>
              : item.paymentStatus === "PAID" ? <span className="fc-paid">Đã thu</span>
              : item.paymentStatus === "PARTIAL" ? "Thu một phần (cũ)" : item.paymentStatus}</td>
            <td>{date(item.createdAt)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  );
}
