
import { useEffect, useState } from "react";
import {
  getAllFees,
  createFee,
  updateFee,
  deleteFee,
} from "../services/feeApi";
import FeeForm from "../components/FeeForm";

function FeeList({ isAdmin = false }) {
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
      <h1>{isAdmin ? "Quản lý loại phí" : "Danh sách loại phí"}</h1>

      {!isAdmin && (
        <div className="mock-notice" role="status" style={{ marginBottom: "16px" }}>
          <span className="badge badge-voluntary">Chỉ xem</span>
          Tài khoản Người thu tiền chỉ được xem danh sách loại phí, không được thêm, sửa hoặc ngừng sử dụng.
        </div>
      )}

      {isAdmin && (
        <div style={{ marginBottom: "20px" }}>
          <button type="button" onClick={handleAdd}>
            + Thêm loại phí
          </button>
        </div>
      )}

      {isAdmin && showForm && (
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
                {isAdmin && <th>Thao tác</th>}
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
                    {Number(fee.unitPrice).toLocaleString("vi-VN")} đ
                  </td>
                  <td>
                    {fee.isActive
                      ? "Đang hoạt động"
                      : "Ngừng hoạt động"}
                  </td>
                  {isAdmin && (
                    <td>
                      <button
                        type="button"
                        onClick={() => handleEdit(fee)}
                      >
                        Sửa
                      </button>

                      {fee.isActive && (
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
                  )}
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
