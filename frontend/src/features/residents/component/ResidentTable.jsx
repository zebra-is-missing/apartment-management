import PaymentIcon from "../../payment/components/PaymentIcon";

export default function ResidentTable({
                                          residents,
                                          totalCount,
                                          loading,
                                          onDetail,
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
                        <th>Ngày sinh</th>
                        <th>Giới tính</th>
                        <th>Số điện thoại</th>
                        <th>CCCD/CMND</th>
                        <th>Thao tác</th>
                    </tr>
                    </thead>

                    <tbody>
                    {residents.map((resident) => (
                        <tr key={resident.id}>
                            <td>
                                <div className="identity">
                    <span className="fee-icon tone-purple">
                      <PaymentIcon name="users" />
                    </span>
                                    <div>
                                        <strong>{resident.fullName}</strong>
                                        <small>ID: {resident.id}</small>
                                    </div>
                                </div>
                            </td>

                            <td>{resident.dateOfBirth || "-"}</td>
                            <td>{resident.gender || "-"}</td>
                            <td>{resident.phoneNumber || "-"}</td>
                            <td>{resident.idCardNumber || "-"}</td>

                            <td>
                                <div
                                    style={{
                                        display: "flex",
                                        gap: 8,
                                        alignItems: "center",
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="icon-btn"
                                        title="Xem chi tiết"
                                        aria-label="Xem chi tiết"
                                        onClick={() => onDetail(resident)}
                                    >
                                        <PaymentIcon name="eye" />
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => onEdit(resident)}
                                    >
                                        Sửa
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => onDelete(resident)}
                                    >
                                        Xóa
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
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