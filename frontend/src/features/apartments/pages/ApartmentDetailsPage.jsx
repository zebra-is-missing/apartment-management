import { useEffect, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { apartmentApi } from "../api/apartmentApi";
import { apartmentResidentsPath } from "../apartmentPaths";
import { workspaceApi } from "../../payment/api/workspaceApi";
import { debtSummary, occupancyOn } from "../apartmentOverview";
import PaymentIcon from "../../payment/components/PaymentIcon";
import useRemote from "../../payment/hooks/useRemote";
import { formatCurrency, formatDate } from "../../payment/utils/formatters";
import { residentApi } from "../../residents/api/residentApi";
import "../components/ApartmentDetails.css";

const getApartment = ({ id }, options) => apartmentApi.getById(id, options);
const getResidents = ({ id }, options) => residentApi.getByApartmentId(id, options);

const getAssignedFees = ({ id }, options) => workspaceApi.obligations({ apartmentId: id }, options);

const occupancyStyle = {
  "Đang cư trú": "badge-paid",
  "Sắp vào ở": "badge-required",
  "Đã chuyển đi": "badge-unpaid",
  "Chưa rõ": "badge-unpaid",
};

const feeStatuses = {
  PAID: { label: "Đã thanh toán", style: "badge-paid" },
  PARTIAL: { label: "Thanh toán một phần", style: "badge-required" },
  UNPAID: { label: "Chưa thanh toán", style: "badge-unpaid" },
};

function LoadState({ resource, label }) {
  if (resource.loading) {
    return <div className="state-box" role="status">Đang tải {label}…</div>;
  }
  if (resource.error) {
    return (
      <div className="state-box" role="alert">
        {resource.error}
        <button type="button" className="btn btn-secondary btn-sm" onClick={resource.reload}>Thử lại</button>
      </div>
    );
  }
  return null;
}

function ResidentDrawer({ apartment, residents, members, dismiss }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="apartment-resident-drawer" aria-labelledby="resident-drawer-title"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => {
        if (event.target === ref.current && event.clientX < ref.current.getBoundingClientRect().left) dismiss();
      }}>
      <div className="surface-heading">
        <h3 id="resident-drawer-title">Cư dân căn hộ {apartment.apartmentNumber}</h3>
        <button type="button" className="btn btn-secondary btn-sm" onClick={dismiss}>Đóng</button>
      </div>
      <LoadState resource={residents} label="cư dân" />
      {residents.data && (members.length ? (
        <ul className="apartment-resident-list">
          {members.map((member) => (
            <li key={member.linkId}>
              <Link to={`/residents/${member.residentId}?apartmentId=${encodeURIComponent(apartment.id)}`}>
                <span><strong>{member.fullName}</strong><small>
                  {member.isHeadOfHousehold ? "Chủ hộ" : member.relationshipToHead || "Thành viên"}
                  {member.moveInDate && ` · Vào ở ${formatDate(member.moveInDate)}`}
                </small></span>
                <span className={`badge ${occupancyStyle[member.status]}`}>{member.status}</span>
                <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="state-box">Căn hộ chưa có cư dân được liên kết.</p>)}
    </dialog>
  );
}

function ApartmentContents({ apartment }) {
  const id = apartment.id;
  const [params, setParams] = useSearchParams();
  function dismissResidents() {
    const next = new URLSearchParams(params);
    next.delete("panel");
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const residents = useRemote(getResidents, { id });
  const fees = useRemote(getAssignedFees, { id });
  const members = (residents.data ?? []).flatMap((resident) =>
    (resident.apartments ?? [])
      .filter((link) => String(link.apartmentId) === String(id))
      .map((link) => ({ residentId: resident.id, fullName: resident.fullName, status: occupancyOn(link), ...link }))
  ).sort((left, right) =>
    Number(left.status !== "Đang cư trú") - Number(right.status !== "Đang cư trú") ||
    Number(Boolean(right.isHeadOfHousehold)) - Number(Boolean(left.isHeadOfHousehold))
  );

  const balance = fees.data && debtSummary(fees.data);
  const currentCount = new Set(
    members.filter((member) => member.status === "Đang cư trú").map((member) => member.residentId)
  ).size;

  return (
    <>
      <header className="page-header">
        <div className="apartment-overview-heading">
          <span className="fee-icon tone-purple"><PaymentIcon name="building" size={25} /></span>
          <h2>Căn hộ {apartment.apartmentNumber}</h2>
        </div>
      </header>

      <section className="surface" id="thong-tin" aria-labelledby="apartment-facts-title">
        <div className="surface-heading"><h3 id="apartment-facts-title">Thông tin căn hộ</h3></div>
        <dl className="apartment-overview-facts">
          <div><dt>Số căn hộ</dt><dd>{apartment.apartmentNumber}</dd></div>
          <div><dt>Tầng</dt><dd>{apartment.floor ?? "—"}</dd></div>
          <div><dt>Diện tích</dt><dd>{apartment.area == null ? "—" : `${Number(apartment.area).toLocaleString("vi-VN")} m²`}</dd></div>
          <div><dt>Loại căn hộ</dt><dd>{apartment.apartmentType || "—"}</dd></div>
          <div><dt>Đang cư trú</dt><dd>{residents.data && members.length ? `${currentCount} người` : "Chưa có thông tin"}</dd></div>
        </dl>
      </section>

      <section className="surface" id="thanh-vien" aria-labelledby="apartment-members-title">
        <div className="surface-heading">
          <h3 id="apartment-members-title">Thành viên hộ gia đình</h3>
          <Link className="btn btn-secondary" aria-haspopup="dialog" replace preventScrollReset to={apartmentResidentsPath(id)}>Xem cư dân</Link>
        </div>
        {params.get("panel") === "residents" && (
          <ResidentDrawer apartment={apartment} members={members} residents={residents} dismiss={dismissResidents} />
        )}
      </section>

      <section className="surface" id="khoan-phi" aria-labelledby="apartment-fees-title">
        <div className="surface-heading">
          <h3 id="apartment-fees-title">Khoản phí của căn hộ</h3>
          <Link className="btn btn-primary" to={`/payments/collect?apartmentId=${encodeURIComponent(id)}`}>Thu phí</Link>
        </div>
        <LoadState resource={fees} label="khoản phí" />
        {balance && <dl className="apartment-overview-facts">
          <div><dt>Còn phải thu</dt><dd>{formatCurrency(balance.outstanding)}</dd></div>
          <div><dt>Trong đó quá hạn</dt><dd>{formatCurrency(balance.overdue)}</dd></div>
        </dl>}
        {fees.data && (fees.data.length ? (
          <div className="table-responsive">
            <table className="data-table">
              <thead><tr><th>Loại phí</th><th>Kỳ thu</th><th>Hạn thanh toán</th><th className="text-right">Số tiền khoản thu</th><th className="text-right">Còn phải thu</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {[...fees.data].sort((left, right) => (right.feePeriod ?? "").localeCompare(left.feePeriod ?? "")).map((fee) => {
                  const status = feeStatuses[fee.paymentStatus];
                  return (
                    <tr key={fee.apartmentFeeId}>
                      <td><strong>{fee.feeName || `Loại phí #${fee.feeId}`}</strong></td>
                      <td>{fee.feePeriod || "—"}</td>
                      <td>{fee.dueDate ? formatDate(fee.dueDate) : "—"}</td>
                      <td className="text-right">{fee.requirement === "VOLUNTARY" ? "Tự nguyện" : formatCurrency(fee.amountDue)}</td>
                      <td className="text-right">{fee.requirement === "MANDATORY" ? formatCurrency(fee.outstandingAmount) : "—"}</td>
                      <td><span className={`badge ${status?.style ?? "badge-unpaid"}`}>{status?.label ?? "—"}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="state-box">Căn hộ chưa có khoản phí.</div>)}
      </section>
    </>
  );
}

export default function ApartmentDetailsPage() {
  const { apartmentId } = useParams();
  const apartment = useRemote(getApartment, { id: apartmentId });

  return (
    <div className="page-container apartment-overview">
      <nav aria-label="Vị trí trang căn hộ">
        <Link className="btn btn-secondary" to="/apartments">← Danh sách căn hộ</Link>
      </nav>
      <LoadState resource={apartment} label="thông tin căn hộ" />
      {apartment.data && <ApartmentContents key={apartment.data.id} apartment={apartment.data} />}
    </div>
  );
}