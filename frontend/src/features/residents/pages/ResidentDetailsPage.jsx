import { Link, useParams, useSearchParams } from "react-router-dom";
import { apartmentPath, apartmentResidentsPath } from "../../apartments/apartmentPaths";
import { occupancyOn } from "../../apartments/apartmentOverview";
import { formatDate } from "../../payment/utils/formatters";
import useRemote from "../../payment/hooks/useRemote";
import ResidenceDeclarations from "../component/ResidenceDeclarations";
import ResidenceHistory from "../component/ResidenceHistory";
import { residentApi } from "../api/residentApi";

const getResident = ({ id }, options) => residentApi.getById(id, options);

export default function ResidentDetailsPage({ isAdmin }) {
  const { residentId } = useParams();
  const [params] = useSearchParams();
  const origin = params.get("apartmentId");
  const { data: resident, loading, error, reload } = useRemote(getResident, { id: residentId });
  const stays = resident?.apartments ?? [];
  const current = stays.find((link) => occupancyOn(link) === "Đang cư trú");

  return (
    <div className="page-container apartment-overview">
      <nav aria-label="Vị trí hồ sơ cư dân">
        <Link className="btn btn-secondary" to={origin ? apartmentResidentsPath(origin) : "/residents"}>
          ← Danh sách cư dân
        </Link>
      </nav>
      {loading && <p className="state-box" role="status">Đang tải hồ sơ cư dân…</p>}
      {error && (
        <div className="state-box" role="alert">
          {error} <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>Thử lại</button>
        </div>
      )}
      {resident && (
        <>
          <header className="page-header"><h2>{resident.fullName}</h2></header>
          <section className="surface" aria-labelledby="resident-details-title">
            <div className="surface-heading"><h3 id="resident-details-title">Thông tin cư dân</h3></div>
            <dl className="apartment-overview-facts">
              <div><dt>Họ và tên</dt><dd>{resident.fullName}</dd></div>
              <div><dt>Mã cư dân</dt><dd>{resident.id}</dd></div>
              {isAdmin && (
                <>
                  <div><dt>Ngày sinh</dt><dd>{formatDate(resident.dateOfBirth)}</dd></div>
                  <div><dt>Giới tính</dt><dd>{resident.gender || "—"}</dd></div>
                  <div><dt>Số điện thoại</dt><dd>{resident.phoneNumber || "—"}</dd></div>
                  <div><dt>CCCD/CMND</dt><dd>{resident.idCardNumber || "—"}</dd></div>
                </>
              )}
            </dl>
          </section>
          <section className="surface" aria-labelledby="resident-apartment-title">
            <div className="surface-heading">
              <h3 id="resident-apartment-title">Căn hộ hiện tại</h3>
              {current && (
                <Link className="btn btn-secondary" to={apartmentPath(current.apartmentId)}>Mở căn hộ</Link>
              )}
            </div>
            {current ? (
              <dl className="apartment-overview-facts">
                <div><dt>Căn hộ</dt><dd>{current.apartmentNumber ?? `#${current.apartmentId}`}</dd></div>
                <div><dt>Quan hệ với chủ hộ</dt><dd>{current.isHeadOfHousehold ? "Chủ hộ" : current.relationshipToHead || "—"}</dd></div>
                <div><dt>Ngày vào ở</dt><dd>{formatDate(current.moveInDate)}</dd></div>
                <div><dt>Trạng thái</dt><dd>Đang cư trú</dd></div>
              </dl>
            ) : <p className="state-box">Chưa có căn hộ đang cư trú.</p>}
          </section>
          <ResidenceHistory key={`history-${resident.id}`} residentId={resident.id} stays={stays}
            currentLinkId={current?.linkId} isAdmin={isAdmin} deceased={resident.residencyStatus === "DECEASED"}
            onSaved={reload} />
          {isAdmin && <ResidenceDeclarations key={resident.id} residentId={resident.id} isAdmin />}
        </>
      )}
    </div>
  );
}
