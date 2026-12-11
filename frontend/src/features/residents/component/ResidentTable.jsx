import { Link } from "react-router-dom";
import { occupancyOn } from "../../apartments/apartmentOverview";
import { apartmentPath } from "../../apartments/apartmentPaths";
import PaymentIcon from "../../payment/components/PaymentIcon";

const STATUS_LABELS = {
    RESIDING: { text: "Đang cư trú", className: "badge-success" },
    MOVED_OUT: { text: "Đã chuyển đi", className: "badge-warning" },
    SCHEDULED: { text: "Sắp vào ở", className: "badge-neutral" },
    DECEASED: { text: "Đã mất", className: "badge-neutral" },
    UNASSIGNED: { text: "Chưa gán căn hộ", className: "badge-neutral" },
};

export default function ResidentTable({
                                          residents,
                                          totalCount,
                                          loading,
                                          showPrivate,
                                          apartmentId,
                                          onEdit,
                                          onDelete,
                                      }) {
    return (
        <>
            <div className="table-responsive">
                <table className="data-table">
                    <thead>
                    <tr>
                        <th>Cư dân</th>
                        {!apartmentId && <th>Căn hộ</th>}
                        <th>Trạng thái</th>
                        {showPrivate && <><th>Số điện thoại</th><th>CCCD/CMND</th></>}
                        {(onEdit || onDelete) && <th>Thao tác</th>}
                    </tr>
                    </thead>

                    <tbody>
                    {residents.map((resident) => {
                        const scopedLinks = (resident.apartments ?? [])
                            .filter((link) => String(link.apartmentId) === apartmentId)
                            .sort((left, right) => (right.moveInDate ?? "").localeCompare(left.moveInDate ?? ""));
                        const scopedLink = scopedLinks.find((link) => occupancyOn(link) === "Đang cư trú") ?? scopedLinks[0];
                        const statusInfo = STATUS_LABELS[resident.residencyStatus] || STATUS_LABELS.UNASSIGNED;
                        const profilePath = `/residents/${resident.id}${apartmentId ? `?apartmentId=${encodeURIComponent(apartmentId)}` : ""}`;

                        return (
                            <tr key={resident.id}>
                                <td>
                                    <div className="identity">
                                            <span className="fee-icon tone-purple">
                                                <PaymentIcon name="users" />
                                            </span>
                                        <div>
                                            <Link className="apartment-record-link" to={profilePath}>{resident.fullName}</Link>
                                            <small>
                                                ID: {resident.id}{showPrivate && resident.gender ? ` · ${resident.gender}` : ""}
                                            </small>
                                        </div>
                                    </div>
                                </td>

                                {!apartmentId && <td>
                                    {resident.apartmentId != null ? (
                                        <div>
                                            <Link className="apartment-record-link" to={apartmentPath(resident.apartmentId)}>
                                                {resident.apartmentNumber ?? `Căn hộ #${resident.apartmentId}`}
                                            </Link>
                                            {resident.isHeadOfHousehold && (
                                                <div>
                                                    <small>Chủ hộ</small>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        "-"
                                    )}
                                </td>}

                                <td>
                                    <span className={`badge ${scopedLink ? "badge-required" : statusInfo.className}`}>
                                        {scopedLink ? occupancyOn(scopedLink) : statusInfo.text}
                                    </span>
                                </td>

                                {showPrivate && <><td>{resident.phoneNumber || "-"}</td><td>{resident.idCardNumber || "-"}</td></>}

                                {(onEdit || onDelete) && <td>
                                    <div
                                        style={{
                                            display: "flex",
                                            gap: 8,
                                            alignItems: "center",
                                        }}
                                    >
                                        {onEdit && (
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => onEdit(resident)}
                                            >
                                                Sửa
                                            </button>
                                        )}

                                        {onDelete && (
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                onClick={() => onDelete(resident)}
                                            >
                                                Xóa
                                            </button>
                                        )}
                                    </div>
                                </td>}
                            </tr>
                        );
                    })}
                    </tbody>
                </table>

                {!loading && residents.length === 0 && (
                    <div className="state-box">
                        Không có cư dân phù hợp.
                    </div>
                )}

                {loading && (
                    <div className="state-box">
                        Đang tải danh sách cư dân...
                    </div>
                )}
            </div>

            <div className="table-pagination">
                Hiển thị {residents.length} / {totalCount} cư dân
            </div>
        </>
    );
}
