
import { useState } from "react";

const emptyForm = {
  apartmentId: "",
  feeId: "",
  feePeriod: "",
  amountDue: "",
  dueDate: "",
  paymentStatus: "UNPAID",
};

function ApartmentFeeForm({
  initialData,
  defaultApartmentId = "",
  apartments = [],
  fees,
  onSubmit,
  onCancel,
}) {
  const [formData, setFormData] = useState(
    initialData
      ? {
          apartmentId: initialData.apartmentId,
          feeId: initialData.feeId,
          feePeriod: initialData.feePeriod,
          amountDue: initialData.amountDue,
          dueDate: initialData.dueDate,
          paymentStatus: initialData.paymentStatus,
        }
      : { ...emptyForm, apartmentId: defaultApartmentId }
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const apartmentId = Number(formData.apartmentId);
    const feeId = Number(formData.feeId);
    const amountDue = Number(formData.amountDue);

    if (
      !Number.isSafeInteger(apartmentId) ||
      apartmentId <= 0 ||
      !Number.isSafeInteger(feeId) ||
      feeId <= 0
    ) {
      setError("ID căn hộ và loại phí phải là số nguyên dương.");
      return;
    }

    if (
      formData.amountDue === "" ||
      !Number.isFinite(amountDue) ||
      amountDue < 0
    ) {
      setError("Số tiền phải là số không âm.");
      return;
    }

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(formData.feePeriod)) {
      setError("Kỳ thu phải có dạng YYYY-MM.");
      return;
    }

    if (!formData.dueDate) {
      setError("Vui lòng chọn hạn thanh toán.");
      return;
    }

    setSaving(true);

    try {
      await onSubmit({
        apartmentId,
        feeId,
        feePeriod: formData.feePeriod,
        amountDue,
        dueDate: formData.dueDate,
        paymentStatus: formData.paymentStatus,
      });
    } catch (err) {
      console.error(err);

      const status = err.response?.status;

      if (status === 409) {
        setError("Khoản thu đã tồn tại trong kỳ này.");
      } else if (status === 400) {
        setError("Dữ liệu không hợp lệ. Hãy kiểm tra lại.");
      } else if (status === 404) {
        setError("Không tìm thấy khoản thu hoặc loại phí.");
      } else {
        setError(
          "Không thể lưu khoản thu. Kiểm tra ID căn hộ và kết nối backend."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const activeFees = fees.filter(
    (fee) =>
      fee.isActive ||
      Number(fee.feeId) === Number(formData.feeId)
  );

  return (
    <form onSubmit={handleSubmit}>
      <h2>
        {initialData ? "Sửa khoản thu" : "Thêm khoản thu"}
      </h2>

      <div>
        <label htmlFor="apartmentId">Căn hộ</label>
        <select
          id="apartmentId"
          name="apartmentId"
          value={formData.apartmentId}
          onChange={handleChange}
          required
        >
          <option value="">Chọn căn hộ</option>
          {formData.apartmentId && !apartments.some((item) => String(item.id) === String(formData.apartmentId)) && (
            <option value={formData.apartmentId}>Căn hộ #{formData.apartmentId}</option>
          )}
          {apartments.map((item) => (
            <option key={item.id} value={item.id}>Căn hộ {item.apartmentNumber}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="feeId">Loại phí</label>
        <select
          id="feeId"
          name="feeId"
          value={formData.feeId}
          onChange={handleChange}
          required
        >
          <option value="">-- Chọn loại phí --</option>

          {activeFees.map((fee) => (
            <option key={fee.feeId} value={fee.feeId}>
              {fee.feeName} -{" "}
              {Number(fee.unitPrice).toLocaleString("vi-VN")} đ
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="feePeriod">Kỳ thu (YYYY-MM)</label>
        <input
          id="feePeriod"
          name="feePeriod"
          type="month"
          value={formData.feePeriod}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label htmlFor="amountDue">Số tiền phải thu</label>
        <input
          id="amountDue"
          name="amountDue"
          type="number"
          min="0"
          step="0.01"
          value={formData.amountDue}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label htmlFor="dueDate">Hạn thanh toán</label>
        <input
          id="dueDate"
          name="dueDate"
          type="date"
          value={formData.dueDate}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label htmlFor="paymentStatus">
          Trạng thái thanh toán
        </label>
        <select
          id="paymentStatus"
          name="paymentStatus"
          value={formData.paymentStatus}
          onChange={handleChange}
        >
          <option value="UNPAID">Chưa thanh toán</option>
          <option value="PARTIAL">Thanh toán một phần</option>
          <option value="PAID">Đã thanh toán</option>
        </select>
      </div>

      {error && (
        <p role="alert" style={{ color: "red" }}>
          {error}
        </p>
      )}

      <div>
        <button type="submit" disabled={saving}>
          {saving ? "Đang lưu..." : "Lưu"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
        >
          Hủy
        </button>
      </div>
    </form>
  );
}

export default ApartmentFeeForm;
