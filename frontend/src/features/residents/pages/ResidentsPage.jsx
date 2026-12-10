import { useEffect, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { apartmentResidentsPath } from "../../apartments/apartmentPaths";
import { apartmentApi } from "../../apartments/api/apartmentApi";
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
    apartmentId: "",
    isHeadOfHousehold: false,
    relationshipToHead: "",
    moveInDate: "",
    moveOutDate: "",
};

export default function ResidentsPage({ isAdmin }) {
    const [params] = useSearchParams();
    const id = params.get("apartmentId");
    return id ? <Navigate replace to={apartmentResidentsPath(id)} /> : <ResidentDirectory isAdmin={isAdmin} />;
}

function ResidentDirectory({ isAdmin }) {
    const [residents, setResidents] = useState([]);
    const [apartments, setApartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [genderFilter, setGenderFilter] = useState("");
    const [apartmentFilter, setApartmentFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);

    async function loadResidents() {
        setLoading(true);
        setError("");

        try {
            const data = await residentApi.getAll();
            setResidents(Array.isArray(data) ? data : data?.content ?? []);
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
                const [resData, aptRes] = await Promise.all([
                    residentApi.getAll(),
                    apartmentApi.getAll(),
                ]);

                if (!ignore) {
                    setResidents(
                        Array.isArray(resData) ? resData : resData?.content ?? []
                    );
                    setApartments(
                        Array.isArray(aptRes) ? aptRes : aptRes?.content ?? []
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

            const matchApartment =
                !apartmentFilter ||
                String(r.apartmentId ?? "") === String(apartmentFilter);

            const matchStatus =
                !statusFilter ||
                String(r.residencyStatus ?? "") === statusFilter;

            return matchSearch && matchGender && matchApartment && matchStatus;
        });
    }, [residents, search, genderFilter, apartmentFilter, statusFilter]);

    const residingCount = residents.filter(
        (r) => r.residencyStatus === "RESIDING"
    ).length;
    const unassignedCount = residents.filter(
        (r) => r.residencyStatus === "UNASSIGNED"
    ).length;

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
            apartmentId: resident.apartmentId ? String(resident.apartmentId) : "",
            isHeadOfHousehold: Boolean(resident.isHeadOfHousehold),
            relationshipToHead: resident.relationshipToHead ?? "",
            moveInDate: resident.moveInDate
                ? String(resident.moveInDate).slice(0, 10)
                : "",
            moveOutDate: resident.moveOutDate
                ? String(resident.moveOutDate).slice(0, 10)
                : "",
        });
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
        const { name, value, type, checked } = e.target;
        setForm((prev) => ({
            ...prev,
            ...(name === "apartmentId" && value !== prev.apartmentId ? {
                isHeadOfHousehold: false,
                relationshipToHead: "",
                moveInDate: "",
                moveOutDate: "",
            } : {}),
            [name]: type === "checkbox" ? checked : value,
        }));
    }

    async function handleSubmit(e) {
        e.preventDefault();

        const payload = {
            fullName: form.fullName.trim(),
            dateOfBirth: form.dateOfBirth || null,
            gender: form.gender || null,
            phoneNumber: form.phoneNumber.trim() || null,
            idCardNumber: form.idCardNumber.trim() || null,
            apartmentId: form.apartmentId ? Number(form.apartmentId) : null,
            isHeadOfHousehold: Boolean(form.isHeadOfHousehold),
            relationshipToHead: form.relationshipToHead.trim() || null,
            moveInDate: form.moveInDate || null,
            moveOutDate: form.moveOutDate || null,
        };

        const original = residents.find((resident) => resident.id === editingId);
        if (original && payload.apartmentId === original.apartmentId
            && payload.moveInDate === original.moveInDate && payload.moveOutDate === original.moveOutDate
            && payload.isHeadOfHousehold === original.isHeadOfHousehold
            && payload.relationshipToHead === (original.relationshipToHead || null)) {
            payload.apartmentId = null;
        }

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
                    <h2>Cư dân</h2>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={openCreate}
                    >
                        + Thêm cư dân
                    </button>
                )}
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
                    label="Đang cư trú"
                    value={residingCount}
                    money={false}
                    hint="Đã gắn căn hộ"
                    tone="purple"
                    icon="users"
                />

                <Metric
                    label="Chưa gán căn hộ"
                    value={unassignedCount}
                    money={false}
                    hint="Cần cập nhật"
                    tone="blue"
                    icon="users"
                />

                <Metric
                    label="Kết quả lọc"
                    value={filtered.length}
                    money={false}
                    hint="Cư dân phù hợp"
                    tone="amber"
                    icon="search"
                />
            </div>

            {error && !formOpen && (
                <div className="alert alert-error" role="alert">
                    <span>{error}</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadResidents}>Thử lại</button>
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
                            placeholder={isAdmin ? "Tìm theo tên, số điện thoại hoặc CCCD…" : "Tìm theo tên cư dân…"}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </label>

                    <select
                        aria-label="Lọc theo căn hộ"
                        value={apartmentFilter}
                        onChange={(e) => setApartmentFilter(e.target.value)}
                    >
                        <option value="">Tất cả căn hộ</option>
                        {apartments.map((apt) => (
                            <option key={apt.id} value={apt.id}>
                                Phòng {apt.apartmentNumber}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Lọc theo trạng thái cư trú"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">Tất cả trạng thái</option>
                        <option value="RESIDING">Đang cư trú</option>
                        <option value="MOVED_OUT">Đã chuyển đi</option>
                        <option value="SCHEDULED">Sắp vào ở</option>
                        <option value="DECEASED">Đã mất</option>
                        <option value="UNASSIGNED">Chưa gán căn hộ</option>
                    </select>

                    {isAdmin && <select
                        aria-label="Lọc theo giới tính"
                        value={genderFilter}
                        onChange={(e) => setGenderFilter(e.target.value)}
                    >
                        <option value="">Tất cả giới tính</option>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                    </select>}
                </div>

                <ResidentTable
                    residents={filtered}
                    totalCount={residents.length}
                    loading={loading}
                    showPrivate={isAdmin}
                    onEdit={isAdmin ? openEdit : undefined}
                    onDelete={isAdmin ? handleDelete : undefined}
                />
            </section>

            <ResidentForm
                open={isAdmin && formOpen}
                form={form}
                apartments={apartments}
                editingId={editingId}
                submitting={submitting}
                error={error}
                onChange={handleChange}
                onSubmit={handleSubmit}
                onClose={closeForm}
            />
        </div>
    );
}
