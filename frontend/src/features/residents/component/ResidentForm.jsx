export default function ResidentForm({
                                         open,
                                         form,
                                         apartments = [],
                                         editingId,
                                         submitting,
                                         error,
                                         onChange,
                                         onSubmit,
                                         onClose,
                                     }) {
    if (!open) return null;

    return (
        <div
            className="modal-backdrop"
            onClick={() => !submitting && onClose()}
        >
            <section
                className="modal-card"
                role="dialog"
                aria-modal="true"
                aria-label="Biểu mẫu cư dân"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                    <h3>
                        {editingId !== null ? "Chỉnh sửa cư dân" : "Thêm cư dân"}
                    </h3>

                    <button
                        type="button"
                        className="icon-btn"
                        disabled={submitting}
                        onClick={onClose}
                        aria-label="Đóng"
                    >
                        {error && <div className="alert alert-error" role="alert">{error}</div>}
                        ×
                    </button>
                </div>

                <form onSubmit={onSubmit}>
                    <div
                        className="modal-body"
                        style={{ display: "grid", gap: 16 }}
                    >
                        <label className="workspace-field">
                            <span>Họ và tên</span>
                            <input
                                type="text"
                                name="fullName"
                                value={form.fullName}
                                onChange={onChange}
                                required
                                placeholder="Ví dụ: Nguyễn Văn A"
                            />
                        </label>

                        <label className="workspace-field">
                            <span>Ngày sinh</span>
                            <input
                                type="date"
                                name="dateOfBirth"
                                value={form.dateOfBirth}
                                onChange={onChange}
                            />
                        </label>

                        <label className="workspace-field">
                            <span>Giới tính</span>
                            <select
                                name="gender"
                                value={form.gender}
                                onChange={onChange}
                            >
                                <option value="">-- Chọn giới tính --</option>
                                <option value="Nam">Nam</option>
                                <option value="Nữ">Nữ</option>
                                <option value="Khác">Khác</option>
                            </select>
                        </label>

                        <label className="workspace-field">
                            <span>Số điện thoại</span>
                            <input
                                type="text"
                                name="phoneNumber"
                                value={form.phoneNumber}
                                onChange={onChange}
                                placeholder="Ví dụ: 0912345678"
                            />
                        </label>

                        <label className="workspace-field">
                            <span>CCCD/CMND</span>
                            <input
                                type="text"
                                name="idCardNumber"
                                value={form.idCardNumber}
                                onChange={onChange}
                                placeholder="Ví dụ: 001200012345"
                            />
                        </label>

                        <label className="workspace-field">
                            <span>Căn hộ liên kết</span>
                            <select
                                name="apartmentId"
                                value={form.apartmentId}
                                onChange={onChange}
                            >
                                <option value="">{editingId !== null ? "Không cập nhật căn hộ" : "Chưa gán căn hộ"}</option>
                                {apartments.map((apt) => (
                                    <option key={apt.id} value={apt.id}>
                                        Phòng {apt.apartmentNumber} (Tầng {apt.floor})
                                    </option>
                                ))}
                            </select>
                        </label>

                        {form.apartmentId && (
                            <>
                                <label
                                    className="workspace-field"
                                    style={{
                                        display: "flex",
                                        flexDirection: "row",
                                        alignItems: "center",
                                        gap: 10,
                                    }}
                                >
                                    <input
                                        type="checkbox"
                                        name="isHeadOfHousehold"
                                        checked={Boolean(form.isHeadOfHousehold)}
                                        onChange={onChange}
                                        style={{ width: "auto" }}
                                    />
                                    <span>Là chủ hộ</span>
                                </label>

                                <label className="workspace-field">
                                    <span>Quan hệ với chủ hộ</span>
                                    <input
                                        type="text"
                                        name="relationshipToHead"
                                        value={form.relationshipToHead}
                                        onChange={onChange}
                                        placeholder="Ví dụ: Chủ hộ, Vợ/Chồng, Con..."
                                    />
                                </label>

                                <label className="workspace-field">
                                    <span>Ngày dọn vào</span>
                                    <input
                                        type="date"
                                        name="moveInDate"
                                        value={form.moveInDate}
                                        onChange={onChange}
                                    />
                                </label>

                                <label className="workspace-field">
                                    <span>Ngày chuyển đi (để trống nếu đang ở)</span>
                                    <input
                                        type="date"
                                        name="moveOutDate"
                                        value={form.moveOutDate}
                                        onChange={onChange}
                                    />
                                </label>
                            </>
                        )}

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: 12,
                            }}
                        >
                            <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={submitting}
                                onClick={onClose}
                            >
                                Hủy
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={submitting}
                            >
                                {submitting ? "Đang lưu..." : "Lưu cư dân"}
                            </button>
                        </div>
                    </div>
                </form>
            </section>
        </div>
    );
}
