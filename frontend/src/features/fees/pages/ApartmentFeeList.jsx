import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apartmentApi } from "../../apartments/api/apartmentApi";
import { apartmentPath } from "../../apartments/apartmentPaths";
import useRemote from "../../payment/hooks/useRemote";
import { formatCurrency, formatDate } from "../../payment/utils/formatters";
import ApartmentFeeForm from "../components/ApartmentFeeForm";
import {
  createApartmentFee,
  deleteApartmentFee,
  getAllApartmentFees,
  getFeesByApartmentId,
  updateApartmentFee,
} from "../services/apartmentFeeApi";
import { getAllFees } from "../services/feeApi";

const loadApartments = async (_, signalOptions) => {
  const result = await apartmentApi.getAll(signalOptions);
  return Array.isArray(result) ? result : result?.content ?? [];
};

async function loadFees({ apartmentId }, options) {
  const [items, fees] = await Promise.all([
    apartmentId ? getFeesByApartmentId(apartmentId, options) : getAllApartmentFees(options),
    getAllFees(options),
  ]);
  return { items, fees };
}

const statuses = {
  UNPAID: "Chưa thanh toán",
  PARTIAL: "Thanh toán một phần",
  PAID: "Đã thanh toán",
};

export default function ApartmentFeeList({ isAdmin = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const apartmentFilter = searchParams.get("apartmentId") || "";
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [form, setForm] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const apartmentResource = useRemote(loadApartments);
  const feeResource = useRemote(loadFees, { apartmentId: apartmentFilter });
  const apartments = apartmentResource.data ?? [];
  const items = feeResource.data?.items ?? [];
  const fees = feeResource.data?.fees ?? [];
  const apartmentNames = new Map(apartments.map((item) => [String(item.id), item.apartmentNumber]));
  const feeNames = new Map(fees.map((fee) => [String(fee.feeId), fee.feeName]));
  const filteredItems = items.filter((item) => statusFilter === "ALL" || item.paymentStatus === statusFilter);

  function switchApartment(value) {
    setForm(null);
    setError("");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("tab", "apartmentFees");
      if (value) next.set("apartmentId", value);
      else next.delete("apartmentId");
      return next;
    });
  }

  async function handleSave(data) {
    if (form.item) await updateApartmentFee(form.item.apartmentFeeId, data);
    else await createApartmentFee(data);
    setForm(null);
    feeResource.reload();
  }

  async function handleDelete(item) {
    if (!window.confirm(`Bạn có chắc muốn xóa khoản thu #${item.apartmentFeeId}?`)) return;
    setDeletingId(item.apartmentFeeId);
    setError("");
    try {
      await deleteApartmentFee(item.apartmentFeeId);
      feeResource.reload();
    } catch (err) {
      setError(err.message || "Không thể xóa khoản thu.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="page-container">
      <header className="page-header">
        <h2>Khoản thu căn hộ</h2>
        {isAdmin && (
          <button className="btn btn-primary" type="button" disabled={feeResource.loading || !!feeResource.error}
            onClick={() => setForm({ scope: apartmentFilter })}>+ Thêm khoản thu</button>
        )}
      </header>

      {isAdmin && form?.scope === apartmentFilter && (
        <section className="surface padded">
          <ApartmentFeeForm
            key={form.item?.apartmentFeeId ?? "new"}
            initialData={form.item}
            defaultApartmentId={apartmentFilter}
            apartments={apartments}
            fees={fees}
            onSubmit={handleSave}
            onCancel={() => setForm(null)}
          />
        </section>
      )}

      <section className="surface">
        <div className="inline-filters">
          <select aria-label="Lọc khoản thu theo căn hộ" value={apartmentFilter}
            onChange={(event) => switchApartment(event.target.value)}>
            <option value="">Tất cả căn hộ</option>
            {apartmentFilter && !apartmentNames.has(apartmentFilter) && (
              <option value={apartmentFilter}>Căn hộ #{apartmentFilter}</option>
            )}
            {apartments.map((item) => <option key={item.id} value={item.id}>Căn hộ {item.apartmentNumber}</option>)}
          </select>
          <select aria-label="Trạng thái khoản thu" value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">Tất cả trạng thái</option>
            {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>

        {apartmentResource.error && (
          <div className="state-box" role="alert">
            Không thể tải danh sách căn hộ.{" "}
            <button type="button" className="btn btn-secondary btn-sm" onClick={apartmentResource.reload}>Thử lại</button>
          </div>
        )}
        {error && <p className="state-box" role="alert">{error}</p>}
        {feeResource.loading ? (
          <p className="state-box" role="status">Đang tải khoản thu…</p>
        ) : feeResource.error ? (
          <div className="state-box" role="alert">
            {feeResource.error}{" "}
            <button type="button" className="btn btn-secondary btn-sm" onClick={feeResource.reload}>Thử lại</button>
          </div>
        ) : filteredItems.length === 0 ? (
          <p className="state-box">Không có khoản thu phù hợp.</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Căn hộ</th><th>Loại phí</th><th>Kỳ thu</th><th className="text-right">Số tiền</th>
                  <th>Hạn thanh toán</th><th>Trạng thái</th>{isAdmin && <th>Thao tác</th>}
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.apartmentFeeId}>
                    <td>
                      <Link className="apartment-record-link" to={apartmentPath(item.apartmentId)}>
                        Căn hộ {apartmentNames.get(String(item.apartmentId)) ?? `#${item.apartmentId}`}
                      </Link>
                    </td>
                    <td>{feeNames.get(String(item.feeId)) ?? `Loại phí #${item.feeId}`}</td>
                    <td>{item.feePeriod}</td>
                    <td className="text-right">{formatCurrency(item.amountDue)}</td>
                    <td>{formatDate(item.dueDate)}</td>
                    <td>{statuses[item.paymentStatus] ?? "—"}</td>
                    {isAdmin && (
                      <td>
                        <div className="apartment-section-actions">
                          <button type="button" className="btn btn-secondary btn-sm"
                            onClick={() => setForm({ item, scope: apartmentFilter })}>Sửa</button>
                          <button type="button" className="btn btn-secondary btn-sm"
                            onClick={() => handleDelete(item)} disabled={deletingId === item.apartmentFeeId}>
                            {deletingId === item.apartmentFeeId ? "Đang xóa…" : "Xóa"}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
