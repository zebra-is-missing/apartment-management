
import { useState } from "react";

const emptyFee = {
  feeName: "",
  feeCategory: "MANDATORY",
  calculationType: "FIXED",
  unitPrice: "",
  isActive: true,
  description: "",
};

function FeeForm({ initialData, onSubmit, onCancel }) {
  const [formData, setFormData] = useState(
    initialData
      ? {
          feeName: initialData.feeName,
          feeCategory: initialData.feeCategory ?? "MANDATORY",
          calculationType: initialData.calculationType ?? "FIXED",
          unitPrice: initialData.unitPrice,
          isActive: initialData.isActive,
          description: initialData.description ?? "",
        }
      : { ...emptyFee }
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.feeName.trim()) {
      setError("Vui lòng nhập tên loại phí.");
      return;
    }

    if (
      formData.unitPrice === "" ||
      !Number.isFinite(Number(formData.unitPrice)) ||
      Number(formData.unitPrice) < 0
    ) {
      setError("Đơn giá phải là số không âm.");
      return;
    }

    setSaving(true);

    try {
      await onSubmit({
        ...formData,
        feeName: formData.feeName.trim(),
        unitPrice: Number(formData.unitPrice),
      });
    } catch (err) {
      setError(
        err.response?.status === 409
          ? "Tên loại phí đã tồn tại."
          : "Không thể lưu loại phí. Vui lòng thử lại."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>{initialData ? "Sửa loại phí" : "Thêm loại phí"}</h2>

      <div>
        <label htmlFor="feeName">Tên loại phí</label>
        <input
          id="feeName"
          name="feeName"
          value={formData.feeName}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label htmlFor="feeCategory">Danh mục</label>
        <select
          id="feeCategory"
          name="feeCategory"
          value={formData.feeCategory}
          onChange={handleChange}
        >
          <option value="MANDATORY">Bắt buộc</option>
          <option value="VOLUNTARY">Tự nguyện</option>
        </select>
      </div>

      <div>
        <label htmlFor="calculationType">Cách tính</label>
        <select
          id="calculationType"
          name="calculationType"
          value={formData.calculationType}
          onChange={handleChange}
        >
          <option value="FIXED">Cố định</option>
          <option value="PER_UNIT">Theo đơn vị</option>
        </select>
      </div>

      <div>
        <label htmlFor="unitPrice">Đơn giá (VNĐ)</label>
        <input
          id="unitPrice"
          name="unitPrice"
          type="number"
          min="0"
          step="0.01"
          value={formData.unitPrice}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label htmlFor="description">Mô tả</label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
        />
      </div>

      <div>
        <label>
          <input
            name="isActive"
            type="checkbox"
            checked={formData.isActive}
            onChange={handleChange}
          />
          Đang hoạt động
        </label>
      </div>

      {error && <p role="alert" style={{ color: "red" }}>{error}</p>}

      <button type="submit" disabled={saving}>
        {saving ? "Đang lưu..." : "Lưu"}
      </button>

      <button type="button" onClick={onCancel} disabled={saving}>
        Hủy
      </button>
    </form>
  );
}

export default FeeForm;
