import { useEffect, useMemo, useState } from "react";
import { residentApi } from "../api/residentApi";
import ResidentForm from "../component/ResidentForm";
import ResidentTable from "../component/ResidentTable";

import PaymentIcon from "../../payment/components/PaymentIcon";
import { Metric } from "../../payment/components/DashboardUI";

const EMPTY_FORM = {
    fullName: "",
    dateOfBirth: "",
    gender: "",
    phoneNumber: "",
    idCardNumber: "",
};

export default function ResidentsPage() {
    const [residents, setResidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [genderFilter, setGenderFilter] = useState("");

    const [detail, setDetail] = useState(null);
    const [formOpen, setFormOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);

    async function loadResidents() {
        setLoading(true);
        setError("");

        try {
            const data = await residentApi.getAll();
            setResidents(
                Array.isArray(data) ? data : data?.content ?? []
            );
        } catch (err) {
            setError(err.message || "Không thể tải danh sách cư dân.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        let ignore = false;

        async function fetchInitial() {
            setLoading(true);
            setError("");

            try {
                const data = await residentApi.getAll();
                if (!ignore) {
                    setResidents(
                        Array.isArray(data) ? data : data?.content ?? []
                    );
                }
            } catch (err) {
                if (!ignore) {
                    setError(err.message || "Không thể tải danh sách cư dân.");
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchInitial();

        return () => {
            ignore = true;
        };
    }, []);

    const filtered = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return residents.filter((r) => {
            const matchSearch =
                !keyword ||
                String(r.fullName ?? "").toLowerCase().includes(keyword) ||
                String(r.phoneNumber ?? "").toLowerCase().includes(keyword) ||
                String(r.idCardNumber ?? "").toLowerCase().includes(keyword);

            const matchGender =
                !genderFilter || String(r.gender ?? "") === genderFilter;

            return matchSearch && matchGender;
        });
    }, [residents, search, genderFilter]);

    const maleCount = residents.filter((r) => r.gender === "Nam").length;
    const femaleCount = residents.filter((r) => r.gender === "Nữ").length;

    function openCreate() {
        setEditingId(null);
        setForm({ ...EMPTY_FORM });
        setError("");
        setSuccess("");
        setFormOpen(true);
    }

    function openEdit(resident) {
        setEditingId(resident.id);
        setForm({
            fullName: resident.fullName ?? "",
            dateOfBirth: resident.dateOfBirth
                ? String(resident.dateOfBirth).slice(0, 10)
                : "",
            gender: resident.gender ?? "",
            phoneNumber: resident.phoneNumber ?? "",
            idCardNumber: resident.idCardNumber ?? "",
        });
        setDetail(null);
        setError("");
        setSuccess("");
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setEditingId(null);
        setForm({ ...EMPTY_FORM });
    }

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();

        const payload = {
            fullName: form.fullName.trim(),
            dateOfBirth: form.dateOfBirth || null,
            gender: form.gender || null,
            phoneNumber: form.phoneNumber.trim() || null,
            idCardNumber: form.idCardNumber.trim() || null,
        };

        if (!payload.fullName) {
            setError("Vui lòng nhập họ và tên cư dân.");
            return;
        }

        setSubmitting(true);
        setError("");

        try {
            if (editingId !== null) {
                await residentApi.update(editingId, payload);
            } else {
                await residentApi.create(payload);
            }

            const wasEditing = editingId !== null;
            closeForm();
            setSuccess(
                wasEditing
                    ? "Cập nhật thông tin cư dân thành công."
                    : "Thêm cư dân mới thành công."
            );
            await loadResidents();
        } catch (err) {
            setError(err.message || "Không thể lưu thông tin cư dân.");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDelete(resident) {
        if (
            !window.confirm(
                `Bạn chắc chắn muốn xóa cư dân ${resident.fullName}?`
            )
        ) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            await residentApi.remove(resident.id);
            if (detail?.id === resident.id) {
                setDetail(null);
            }
            if (editingId === resident.id) {
                closeForm();
            }
            setSuccess("Xóa cư dân thành công.");
            await loadResidents();
        } catch (err) {
            setError(err.message || "Không thể xóa cư dân.");
        }
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <div className="page-eyebrow">QUẢN LÝ · CƯ DÂN</div>
                    <h2>Quản lý cư dân</h2>
                    <p className="muted-text">
                        Quản lý thông tin và danh sách cư dân BlueMoon.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openCreate}
                >
                    + Thêm cư dân
                </button>
            </div>

            <div className="metric-grid">
                <Metric
                    label="Tổng cư dân"
                    value={residents.length}
                    money={false}
                    hint="Dữ liệu thực tế"
                    icon="users"
                />

                <Metric
                    label="Cư dân nam"
                    value={maleCount}
                    money={false}
                    hint="Giới tính Nam"
                    tone="purple"
                    icon="users"
                />

                <Metric
                    label="Cư dân nữ"
                    value={femaleCount}
                    money={false}
                    hint="Giới tính Nữ"
                    tone="blue"
                    icon="users"
                />

                <Metric
                    label="Kết quả tìm kiếm"
                    value={filtered.length}
                    money={false}
                    hint="Cư dân phù hợp"
                    tone="amber"
                    icon="search"
                />
            </div>

            {error && (
                <div className="alert alert-error" role="alert">
                    <span>{error}</span>
                    {!formOpen && (
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={loadResidents}
                        >
                            Thử lại
                        </button>
                    )}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="surface">
                <div className="inline-filters">
                    <label className="search-control">
                        <PaymentIcon name="search" />
                        <input
                            aria-label="Tìm cư dân"
                            placeholder="Tìm theo họ tên, số điện thoại hoặc CCCD..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </label>

                    <select
                        aria-label="Lọc theo giới tính"
                        value={genderFilter}
                        onChange={(e) => setGenderFilter(e.target.value)}
                    >
                        <option value="">Tất cả giới tính</option>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                    </select>
                </div>

                <ResidentTable
                    residents={filtered}
                    totalCount={residents.length}
                    loading={loading}
                    onDetail={(resident) => setDetail(resident)}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                />
            </section>

            {detail && (
                <div
                    className="drawer-backdrop"
                    onClick={() => setDetail(null)}
                >
                    <section
                        className="detail-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Chi tiết cư dân"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="surface-heading">
                            <h3>{detail.fullName}</h3>
                            <button
                                type="button"
                                className="icon-btn"
                                onClick={() => setDetail(null)}
                                aria-label="Đóng chi tiết"
                            >
                                ×
                            </button>
                        </div>

                        <div className="drawer-content">
                            <h4>THÔNG TIN CƯ DÂN</h4>

                            <div className="detail-fields">
                                <p>
                                    <span>Mã cư dân</span>
                                    <strong>{detail.id}</strong>
                                </p>
                                <p>
                                    <span>Họ và tên</span>
                                    <strong>{detail.fullName}</strong>
                                </p>
                                <p>
                                    <span>Ngày sinh</span>
                                    <strong>{detail.dateOfBirth || "-"}</strong>
                                </p>
                                <p>
                                    <span>Giới tính</span>
                                    <strong>{detail.gender || "-"}</strong>
                                </p>
                                <p>
                                    <span>Số điện thoại</span>
                                    <strong>{detail.phoneNumber || "-"}</strong>
                                </p>
                                <p>
                                    <span>CCCD/CMND</span>
                                    <strong>{detail.idCardNumber || "-"}</strong>
                                </p>
                            </div>

                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => openEdit(detail)}
                            >
                                Chỉnh sửa cư dân
                            </button>
                        </div>
                    </section>
                </div>
            )}

            <ResidentForm
                open={formOpen}
                form={form}
                editingId={editingId}
                submitting={submitting}
                onChange={handleChange}
                onSubmit={handleSubmit}
                onClose={closeForm}
            />
        </div>
    );
}