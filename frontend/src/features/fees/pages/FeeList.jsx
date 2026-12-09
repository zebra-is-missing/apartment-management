import { useEffect, useState } from "react";
import {
  getAllFees,
  createFee,
  updateFee,
  deleteFee,
} from "../services/feeApi";
import FeeForm from "../components/FeeForm";

function FeeList() {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingFee, setEditingFee] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadFees = async () => {
    try {
      setError("");
      const data = await getAllFees();
      setFees(data);
    } catch (err) {
      console.error(err);
      setError("Không thể tải danh sách loại phí.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      await loadFees();
    };
    load();
  }, []);

  const handleAdd = () => {
    setEditingFee(null);
    setShowForm(true);
  };

  const handleEdit = (fee) => {
    setEditingFee(fee);
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingFee(null);
    setShowForm(false);
  };

  const handleSave = async (feeData) => {
    if (editingFee) {
      await updateFee(editingFee.feeId, feeData);
    } else {
      await createFee(feeData);
    }

    await loadFees();
    handleCancel();
  };

  const handleDeactivate = async (fee) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn ngừng sử dụng loại phí "${fee.feeName}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(fee.feeId);
      await deleteFee(fee.feeId);
      await loadFees();
    } catch (err) {
      console.error(err);
      setError("Không thể ngừng sử dụng loại phí.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div style={{ padding: "24px", width: "100%", boxSizing: "border-box" }}>
      <h1>Quản lý loại phí</h1>

      <div style={{ marginBottom: "20px" }}>
        <button type="button" onClick={handleAdd}>
          + Thêm loại phí
        </button>
      </div>

      {showForm && (
        <div
          style={{
            border: "1px solid #888",
            padding: "20px",
            marginBottom: "24px",
            borderRadius: "8px",
          }}
        >
          <FeeForm
            key={editingFee?.feeId ?? "new"}
            initialData={editingFee}
            onSubmit={handleSave}
            onCancel={handleCancel}
          />
        </div>
      )}

      {error && <p role="alert" style={{ color: "red" }}>{error}</p>}

      {loading ? (
        <p>Đang tải danh sách loại phí...</p>
      ) : fees.length === 0 ? (
        <p>Chưa có loại phí nào.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            border="1"
            cellPadding="12"
            style={{
              borderCollapse: "collapse",
              width: "100%",
            }}
          >
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên loại phí</th>
                <th>Danh mục</th>
                <th>Cách tính</th>
                <th>Đơn giá</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {fees.map((fee) => (
                <tr key={fee.feeId}>
                  <td>{fee.feeId}</td>
                  <td>{fee.feeName}</td>
                  <td>{fee.feeCategory}</td>
                  <td>{fee.calculationType}</td>
                  <td>
                    {fee.collectionCode ? "Theo khoản thu" : `${Number(fee.unitPrice).toLocaleString("vi-VN")} đ`}
                  </td>
                  <td>
                    {fee.isActive
                      ? "Đang hoạt động"
                      : "Ngừng hoạt động"}
                  </td>
                  <td>
                    {fee.collectionCode ? <span>Mẫu hệ thống</span> : (
                      <button type="button" onClick={() => handleEdit(fee)}>Sửa</button>
                    )}

                    {!fee.collectionCode && fee.isActive && (
                      <button
                        type="button"
                        onClick={() => handleDeactivate(fee)}
                        disabled={deletingId === fee.feeId}
                        style={{ marginLeft: "8px" }}
                      >
                        {deletingId === fee.feeId
                          ? "Đang xử lý..."
                          : "Ngừng hoạt động"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default FeeList;
