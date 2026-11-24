import { useEffect, useState } from "react";
import { residentApi } from "../api/residentApi";
import ResidentForm from "../component/ResidentForm";
import ResidentTable from "../component/ResidentTable";

const EMPTY_FORM = {
    fullName: "",
    dateOfBirth: "",
    gender: "",
    phoneNumber: "",
    idCardNumber: "",
};

export default function ResidentsPage() {
    const [residents, setResidents] = useState([]);
    const [form, setForm] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadResidents = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await residentApi.getAll();
            setResidents(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message || "Không thể tải danh sách cư dân từ server.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let ignore = false;

        async function fetchInitial() {
            setLoading(true);
            setError("");
            try {
                const data = await residentApi.getAll();
                if (!ignore) {
                    setResidents(Array.isArray(data) ? data : []);
                }
            } catch (err) {
                if (!ignore) {
                    setError(err.message || "Không thể tải danh sách cư dân từ server.");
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

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleResetForm = () => {
        setForm(EMPTY_FORM);
        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage("");
        setError("");

        const payload = {
            fullName: form.fullName.trim(),
            dateOfBirth: form.dateOfBirth ? form.dateOfBirth : null,
            gender: form.gender || null,
            phoneNumber: form.phoneNumber.trim() || null,
            idCardNumber: form.idCardNumber.trim() || null,
        };

        try {
            if (editingId !== null) {
                await residentApi.update(editingId, payload);
                setMessage("Cập nhật thông tin cư dân thành công.");
            } else {
                await residentApi.create(payload);
                setMessage("Thêm cư dân mới thành công.");
            }
            handleResetForm();
            await loadResidents();
        } catch (err) {
            setError(err.message || "Lưu dữ liệu cư dân thất bại.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = (resident) => {
        setEditingId(resident.id);
        setForm({
            fullName: resident.fullName || "",
            dateOfBirth: resident.dateOfBirth
                ? String(resident.dateOfBirth).slice(0, 10)
                : "",
            gender: resident.gender || "",
            phoneNumber: resident.phoneNumber || "",
            idCardNumber: resident.idCardNumber || "",
        });
        setMessage("");
        setError("");
    };

    const handleDelete = async (id) => {
        setMessage("");
        setError("");
        try {
            await residentApi.remove(id);
            setMessage("Xóa cư dân thành công.");
            if (editingId === id) {
                handleCancelEdit();
            }
            await loadResidents();
        } catch (err) {
            setError(err.message || "Xóa cư dân thất bại.");
        }
    };

    const handleCancelEdit = () => {
        handleResetForm();
    };

    return (
        <div style={{ padding: "16px" }}>
            <h2>Quản lý cư dân</h2>

            {message && <p style={{ color: "green" }}>{message}</p>}
            {error && <p style={{ color: "red" }}>{error}</p>}

            <ResidentForm
                form={form}
                editingId={editingId}
                submitting={submitting}
                onChange={handleChange}
                onSubmit={handleSubmit}
                onCancel={handleCancelEdit}
            />

            <ResidentTable
                residents={residents}
                loading={loading}
                onEdit={handleEdit}
                onDelete={handleDelete}
            />
        </div>
    );
}