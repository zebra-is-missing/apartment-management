
import { useEffect, useState } from "react";

import {
  getAllApartmentFees,
  createApartmentFee,
  updateApartmentFee,
  deleteApartmentFee,
} from "../services/apartmentFeeApi";

import { getAllFees } from "../services/feeApi";

import ApartmentFeeForm from "../components/ApartmentFeeForm";

function ApartmentFeeList({ isAdmin = false }) {
  const [apartmentFees, setApartmentFees] = useState([]);
  const [fees, setFees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [apartmentFilter, setApartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadData = async () => {
    try {
      setError("");

      const [apartmentFeeData, feeData] = await Promise.all([
        getAllApartmentFees(),
        getAllFees(),
      ]);

      setApartmentFees(apartmentFeeData);
      setFees(feeData);
    } catch (err) {
      console.error(err);
      setError("Không thể tải dữ liệu khoản thu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      await loadData();
    };

    load();
  }, []);

  const getFeeName = (feeId) => {
    const fee = fees.find(
      (item) => Number(item.feeId) === Number(feeId)
    );

    return fee ? fee.feeName : `Fee #${feeId}`;
  };

  const filteredItems = apartmentFees.filter((item) => {
    const matchApartment =
      apartmentFilter.trim() === "" ||
      String(item.apartmentId) === apartmentFilter.trim();

    const matchStatus =
      statusFilter === "ALL" ||
      item.paymentStatus === statusFilter;

    return matchApartment && matchStatus;
  });

  const handleAdd = () => {
    setEditingItem(null);
    setShowForm(true);
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingItem(null);
    setShowForm(false);
  };

  const handleSave = async (data) => {
    if (editingItem) {
      await updateApartmentFee(editingItem.apartmentFeeId, data);
    } else {
      await createApartmentFee(data);
    }

    await loadData();
    handleCancel();
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa khoản thu #${item.apartmentFeeId}?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(item.apartmentFeeId);

      await deleteApartmentFee(item.apartmentFeeId);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Không thể xóa khoản thu.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatMoney = (value) => {
    return `${Number(value).toLocaleString("vi-VN")} đ`;
  };

  return (
    <div style={{ padding: "24px", width: "100%", boxSizing: "border-box" }}>
      <h1>{isAdmin ? "Quản lý khoản thu căn hộ" : "Danh sách khoản thu căn hộ"}</h1>

      {!isAdmin && (
        <div className="mock-notice" role="status" style={{ marginBottom: "16px" }}>
          <span className="badge badge-voluntary">Chỉ xem</span>
          Tài khoản Người thu tiền chỉ được xem danh sách khoản thu, không được tạo, sửa hoặc xóa khoản thu. Để ghi nhận thu tiền, hãy vào mục Thu phí căn hộ.
        </div>
      )}

      {isAdmin && (
        <div style={{ marginBottom: "20px" }}>
          <button type="button" onClick={handleAdd}>
            + Thêm khoản thu
          </button>
        </div>
      )}

      {isAdmin && showForm && (
        <div
          style={{
            border: "1px solid #888",
            borderRadius: "8px",
            padding: "20px",
            marginBottom: "24px",
          }}
        >
          <ApartmentFeeForm
            key={editingItem?.apartmentFeeId ?? "new"}
            initialData={editingItem}
            fees={fees}
            onSubmit={handleSave}
            onCancel={handleCancel}
          />
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "20px",
          flexWrap: "wrap",
        }}
      >
        <input
          type="number"
          min="1"
          step="1"
          placeholder="Lọc theo ID căn hộ"
          value={apartmentFilter}
          onChange={(e) => setApartmentFilter(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Tất cả trạng thái</option>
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

      {loading ? (
        <p>Đang tải danh sách khoản thu...</p>
      ) : filteredItems.length === 0 ? (
        <p>Không có khoản thu phù hợp.</p>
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
                <th>Căn hộ</th>
                <th>Loại phí</th>
                <th>Kỳ thu</th>
                <th>Số tiền</th>
                <th>Hạn thanh toán</th>
                <th>Trạng thái</th>
                {isAdmin && <th>Thao tác</th>}
              </tr>
            </thead>

            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.apartmentFeeId}>
                  <td>{item.apartmentFeeId}</td>
                  <td>{item.apartmentId}</td>
                  <td>{getFeeName(item.feeId)}</td>
                  <td>{item.feePeriod}</td>
                  <td>{formatMoney(item.amountDue)}</td>
                  <td>{item.dueDate}</td>
                  <td>
                    {item.paymentStatus === "PAID"
                      ? "Đã thanh toán"
                      : item.paymentStatus === "PARTIAL"
                        ? "Thanh toán một phần"
                        : "Chưa thanh toán"}
                  </td>
                  {isAdmin && (
                    <td>
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                      >
                        Sửa
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        disabled={deletingId === item.apartmentFeeId}
                        style={{ marginLeft: "8px" }}
                      >
                        {deletingId === item.apartmentFeeId
                          ? "Đang xóa..."
                          : "Xóa"}
                      </button>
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

export default ApartmentFeeList;

