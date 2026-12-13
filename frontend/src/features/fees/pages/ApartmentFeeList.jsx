import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apartmentPath } from "../../apartments/apartmentPaths";
import CorrectionDialog from "../../payment/components/CorrectionDialog";
import "../../payment/corrections.css";
import useRemote from "../../payment/hooks/useRemote";
import { feeCollectionPath } from "../../payment/paymentPaths";
import ApartmentFeeForm from "../components/ApartmentFeeForm";
import FeeNoticeDialog from "../components/FeeNoticeDialog";
import { categories, paymentStatuses, period, money, date, errorText } from "../feeUi";
import {
  createApartmentFee,
  getAllApartmentFees,
  getFeeApartments,
  getFeesByApartmentId,
  updateApartmentFee,
} from "../services/apartmentFeeApi";
import "../fees.css";

const loadApartments = (_, options) => getFeeApartments(options);
const loadCharges = ({ apartmentId }, options) => (
  apartmentId ? getFeesByApartmentId(apartmentId, options) : getAllApartmentFees(options)
);

export default function ApartmentFeeList({ isAdmin = false }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const apartmentFilter = searchParams.get("apartmentId") || "";
  const [status, setStatus] = useState("");
  const [feeName, setFeeName] = useState("");
  const [month, setMonth] = useState("");
  const [form, setForm] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [noticeOpen, setNoticeOpen] = useState(false);

  const { data: apartments = [], error: apartmentError, reload: reloadApartments } = useRemote(loadApartments);
  const { data: charges = [], loading, refreshing, error: chargeError, reload } = useRemote(loadCharges, { apartmentId: apartmentFilter });
  const openForm = form?.scope === apartmentFilter ? form : null;
  const feeNames = [...new Set(charges.map((charge) => charge.feeName))].sort();
  const visible = charges.filter((charge) => (
    (!status || charge.paymentStatus === status) &&
    (!feeName || charge.feeName === feeName) &&
    (!month || charge.feePeriod === month)
  ));

  useEffect(() => {
    const timer = setInterval(reload, 60000);
    return () => clearInterval(timer);
  }, [reload]);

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

  async function add() {
    setOpening(true);
    setError("");
    try {
      const eligibleApartments = await getFeeApartments();
      setForm({ scope: apartmentFilter, apartments: eligibleApartments });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setOpening(false);
    }
  }

  async function save(data) {
    if (openForm.item) await updateApartmentFee(openForm.item.apartmentFeeId, data);
    else await createApartmentFee(data);
    setForm(null);
    reload();
  }

  return (
    <section className="surface fee-page apartment-fee-page">
      <header className="surface-heading fee-heading">
        <h3>Khoản thu căn hộ</h3>
        <div className="fee-actions">
          <button type="button" className="btn btn-secondary" aria-haspopup="dialog" onClick={() => setNoticeOpen(true)}>In thông báo thu phí</button>
          <Link className="btn btn-secondary" to="/payments/funds">Thu quỹ</Link>
          {isAdmin && <button type="button" className="btn btn-primary" aria-haspopup="dialog" disabled={opening} onClick={add}>+ Thêm khoản thu khác</button>}
        </div>
      </header>
      {noticeOpen && <FeeNoticeDialog apartments={apartments} initialApartment={apartmentFilter}
        initialPeriod={month || charges.reduce((latest, charge) => (
          /^\d{4}-(0[1-9]|1[0-2])$/.test(charge.feePeriod) && charge.feePeriod > latest ? charge.feePeriod : latest
        ), "")}
        onDismiss={() => setNoticeOpen(false)} />}
      {openForm && (
        <ApartmentFeeForm
          key={openForm.item?.apartmentFeeId ?? "new"}
          initialData={openForm.item}
          defaultApartmentId={apartmentFilter}
          canEdit={isAdmin}
          apartments={openForm.apartments}
          onSubmit={save}
          onCancel={() => setForm(null)}
        />
      )}
      {lastDeleted && <p className="alert alert-success" role="status">Đã xóa khoản thu #{lastDeleted}. <Link to={`/payments/corrections?action=DELETE_CHARGE&originalId=${lastDeleted}`}>Xem nhật ký</Link></p>}
      {isAdmin && deleting && (
        <CorrectionDialog action="DELETE_CHARGE" originalId={deleting.apartmentFeeId} onDismiss={() => setDeleting(null)}
          onComplete={() => { setLastDeleted(deleting.apartmentFeeId); setDeleting(null); reload(); }}>
          <dl className="receipt-fields">
            <div><dt>Căn hộ</dt><dd>{deleting.apartmentNumber}</dd></div>
            <div><dt>Khoản thu</dt><dd>{deleting.feeName}</dd></div>
            <div><dt>Kỳ thu</dt><dd>{period(deleting.feePeriod)}</dd></div>
            <div><dt>Số tiền</dt><dd>{money(deleting.amountDue)}</dd></div>
            <div><dt>Tình trạng</dt><dd>{paymentStatuses[deleting.paymentStatus] ?? deleting.paymentStatus}</dd></div>
          </dl>
        </CorrectionDialog>
      )}
      <div className="fee-filters">
        <select aria-label="Lọc khoản thu theo căn hộ" value={apartmentFilter}
          onChange={(event) => switchApartment(event.target.value)}>
          <option value="">Tất cả căn hộ</option>
          {apartmentFilter && !apartments.some((apartment) => String(apartment.apartmentId) === apartmentFilter) && (
            <option value={apartmentFilter}>Căn hộ #{apartmentFilter}</option>
          )}
          {apartments.map((apartment) => (
            <option key={apartment.apartmentId} value={apartment.apartmentId}>{apartment.apartmentNumber}</option>
          ))}
        </select>
        <select aria-label="Lọc tình trạng" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Tất cả tình trạng</option>
          {Object.entries(paymentStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Lọc loại phí" value={feeName} onChange={(event) => setFeeName(event.target.value)}>
          <option value="">Tất cả loại phí</option>
          {feeName && !feeNames.includes(feeName) && <option value={feeName}>{feeName}</option>}
          {feeNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <input aria-label="Lọc kỳ thu" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        <button type="button" className="btn btn-secondary" onClick={() => {
          switchApartment("");
          setStatus("");
          setFeeName("");
          setMonth("");
        }}>Xóa bộ lọc</button>
      </div>
      {apartmentError && (
        <p className="state-box fee-error" role="alert">
          Không thể tải danh sách căn hộ. <button type="button" className="btn btn-secondary btn-sm" onClick={reloadApartments}>Thử lại</button>
        </p>
      )}
      {error && <p className="state-box fee-error" role="alert">{error}</p>}
      {chargeError && (
        <p className="state-box fee-error" role="alert">{chargeError} <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>Thử lại</button></p>
      )}
      {loading && <p className="state-box" role="status">Đang tải khoản thu…</p>}
      {refreshing && <p role="status">Đang cập nhật danh sách…</p>}
      {!loading && (!chargeError || charges.length > 0) && (
        visible.length === 0 ? <p className="state-box">Không có khoản thu phù hợp.</p> : (
          <div className="table-responsive">
            <table className="data-table fee-table">
              <thead>
                <tr>
                  <th>ID</th><th>Căn hộ</th><th>Danh mục</th><th>Loại phí</th><th>Kỳ thu</th>
                  <th className="text-right">Số tiền</th><th>Hạn thanh toán</th><th>Tình trạng</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((charge) => (
                  <tr key={charge.apartmentFeeId}>
                    <td>{charge.apartmentFeeId}</td>
                    <td><Link className="apartment-record-link" to={apartmentPath(charge.apartmentId)}>{charge.apartmentNumber}</Link></td>
                    <td>{categories[charge.feeCategory] ?? charge.feeCategory ?? "—"}</td>
                    <td>{charge.feeName}</td>
                    <td>{period(charge.feePeriod)}</td>
                    <td className="text-right">{money(charge.amountDue)}</td>
                    <td>{date(charge.dueDate)}</td>
                    <td>
                      <span className={`fee-status ${charge.paymentStatus}`}>
                        {paymentStatuses[charge.paymentStatus] ?? charge.paymentStatus}
                      </span>
                    </td>
                    <td>
                      <div className="fee-actions fee-row-actions">
                        <button type="button" className="btn btn-secondary btn-sm" aria-haspopup="dialog" disabled={opening}
                          onClick={() => setForm({ item: charge, scope: apartmentFilter })}>
                          Chi tiết
                        </button>
                        {isAdmin && (["UNPAID", "OVERDUE"].includes(charge.paymentStatus)
                          || (charge.paymentStatus === "PAID" && charge.amountDue != null && Number(charge.amountDue) === 0)) && (
                          <button type="button" className="btn btn-secondary btn-sm" disabled={refreshing}
                            onClick={() => setDeleting(charge)}>Xóa khoản thu</button>
                        )}
                        {charge.paymentStatus !== "PAID" && (
                          <Link className="btn btn-primary btn-sm fee-pay-link" to={charge.feeCode === "DONATION" ? `/payments/funds?feeId=${charge.feeId}` : feeCollectionPath(charge)}>Thanh toán</Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </section>
  );
}
