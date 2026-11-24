export default function ResidentForm({
                                         form,
                                         editingId,
                                         submitting,
                                         onChange,
                                         onSubmit,
                                         onCancel,
                                     }) {
    return (
        <form onSubmit={onSubmit} style={{ marginBottom: "24px" }}>
            <h3>{editingId !== null ? "Cập nhật cư dân" : "Thêm cư dân mới"}</h3>

            <div>
                <label>Họ và tên: </label>
                <input
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={onChange}
                    required
                />
            </div>

            <div>
                <label>Ngày sinh: </label>
                <input
                    type="date"
                    name="dateOfBirth"
                    value={form.dateOfBirth}
                    onChange={onChange}
                />
            </div>

            <div>
                <label>Giới tính: </label>
                <select name="gender" value={form.gender} onChange={onChange}>
                    <option value="">-- Chọn giới tính --</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                </select>
            </div>

            <div>
                <label>Số điện thoại: </label>
                <input
                    type="text"
                    name="phoneNumber"
                    value={form.phoneNumber}
                    onChange={onChange}
                />
            </div>

            <div>
                <label>CCCD/CMND: </label>
                <input
                    type="text"
                    name="idCardNumber"
                    value={form.idCardNumber}
                    onChange={onChange}
                />
            </div>

            <div style={{ marginTop: "8px" }}>
                <button type="submit" disabled={submitting}>
                    {submitting
                        ? "Đang lưu..."
                        : editingId !== null
                            ? "Cập nhật"
                            : "Thêm cư dân"}
                </button>

                {editingId !== null && (
                    <button
                        type="button"
                        onClick={onCancel}
                        style={{ marginLeft: "8px" }}
                    >
                        Hủy
                    </button>
                )}
            </div>
        </form>
    );
}