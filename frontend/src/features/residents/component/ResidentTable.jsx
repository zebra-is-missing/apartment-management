export default function ResidentTable({
                                          residents,
                                          loading,
                                          onEdit,
                                          onDelete,
                                      }) {
    if (loading) {
        return <p>Đang tải danh sách cư dân...</p>;
    }

    return (
        <table border="1" cellPadding="8" cellSpacing="0" width="100%">
            <thead>
            <tr>
                <th>ID</th>
                <th>Họ và tên</th>
                <th>Ngày sinh</th>
                <th>Giới tính</th>
                <th>Số điện thoại</th>
                <th>CCCD/CMND</th>
                <th>Thao tác</th>
            </tr>
            </thead>
            <tbody>
            {residents.length === 0 ? (
                <tr>
                    <td colSpan="7" style={{ textAlign: "center" }}>
                        Không có dữ liệu cư dân.
                    </td>
                </tr>
            ) : (
                residents.map((resident) => (
                    <tr key={resident.id}>
                        <td>{resident.id}</td>
                        <td>{resident.fullName}</td>
                        <td>{resident.dateOfBirth || "-"}</td>
                        <td>{resident.gender || "-"}</td>
                        <td>{resident.phoneNumber || "-"}</td>
                        <td>{resident.idCardNumber || "-"}</td>
                        <td>
                            <button type="button" onClick={() => onEdit(resident)}>
                                Sửa
                            </button>
                            <button
                                type="button"
                                onClick={() => onDelete(resident.id)}
                                style={{ marginLeft: "6px" }}
                            >
                                Xóa
                            </button>
                        </td>
                    </tr>
                ))
            )}
            </tbody>
        </table>
    );
}