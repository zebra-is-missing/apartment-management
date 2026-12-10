import { useState } from "react";
import ModalDialog from "../../../components/ui/ModalDialog";
import { period, money, errorText } from "../feeUi";
import { bulkUpdateUtilityFees } from "../services/apartmentFeeApi";

const MAX_AMOUNT = 9999999999.99;

function validAmount(value) {
  return /^\d+(\.\d{1,2})?$/.test(value)
    && Number(value) <= MAX_AMOUNT;
}

export default function BulkUtilityFeeForm({
  fee,
  rows,
  onSaved,
  onCancel,
}) {
  const [amounts, setAmounts] = useState(() =>
    Object.fromEntries(
      rows.map(row => [
        row.apartmentFeeId,
        row.amountDue == null ? "" : String(row.amountDue),
      ])
    )
  );

  const [keyword, setKeyword] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [excelText, setExcelText] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Các dòng hiển thị theo bộ lọc
  const visibleRows = rows.filter(row =>
    row.apartmentNumber
      .toLowerCase()
      .includes(keyword.trim().toLowerCase())
    && (!onlyMissing || amounts[row.apartmentFeeId] === "")
  );

  // Thay đổi số tiền trên một dòng
  function changeAmount(id, value) {
    setAmounts(previous => ({
      ...previous,
      [id]: value,
    }));
    setError("");
  }

  // Chỉ gửi các khoản thu thực sự thay đổi
  const changedRows = rows.filter(row => {
    const value = amounts[row.apartmentFeeId];

    return row.editableAmount
      && value !== ""
      && (
        row.amountDue == null
        || Number(value) !== Number(row.amountDue)
      );
  });

  // Tổng số tiền trên toàn bộ bảng
  const total = rows.reduce((sum, row) => {
    const value = amounts[row.apartmentFeeId];

    return sum + (
      validAmount(value) ? Number(value) : 0
    );
  }, 0);

  const missingCount = rows.filter(
    row => amounts[row.apartmentFeeId] === ""
  ).length;

  // Dán dữ liệu từ Excel
  function applyExcelData() {
    setError("");

    const lines = excelText
      .trim()
      .split(/\r?\n/)
      .filter(line => line.trim());

    if (lines.length === 0) {
      setError("Chưa có dữ liệu Excel.");
      return;
    }

    const apartmentMap = new Map(
      rows.map(row => [
        row.apartmentNumber.trim().toUpperCase(),
        row,
      ])
    );

    const seen = new Set();
    const updates = {};

    for (let i = 0; i < lines.length; i++) {
      const columns = lines[i].split("\t");

      if (columns.length !== 2) {
        setError(`Dòng ${i + 1}: Cần đúng 2 cột dữ liệu.`);
        return;
      }

      const apartmentNumber =
        columns[0].trim().toUpperCase();

      const amount = columns[1].trim();

      const row = apartmentMap.get(apartmentNumber);

      if (!row) {
        setError(
          `Dòng ${i + 1}: Không tìm thấy căn hộ ${apartmentNumber}.`
        );
        return;
      }

      if (seen.has(apartmentNumber)) {
        setError(`Căn hộ ${apartmentNumber} bị trùng.`);
        return;
      }

      seen.add(apartmentNumber);

      if (!row.editableAmount) {
        setError(
          `Căn hộ ${apartmentNumber} đã phát sinh thanh toán.`
        );
        return;
      }

      if (!validAmount(amount)) {
        setError(
          `Dòng ${i + 1}: Số tiền không hợp lệ.`
        );
        return;
      }

      updates[row.apartmentFeeId] = amount;
    }

    // Chỉ cập nhật bảng nếu tất cả dòng đều hợp lệ
    setAmounts(previous => ({
      ...previous,
      ...updates,
    }));

    setExcelText("");
    setShowPaste(false);
  }

  // Gửi dữ liệu lên backend
  async function submit(event) {
    event.preventDefault();
    setError("");

    for (const row of rows) {
      if (!row.editableAmount) continue;

      const value = amounts[row.apartmentFeeId];

      if (value === "" && row.amountDue != null) {
        setError(
          `Không được xóa số tiền của căn hộ ${row.apartmentNumber}.`
        );
        return;
      }

      if (value !== "" && !validAmount(value)) {
        setError(
          `Số tiền căn hộ ${row.apartmentNumber} không hợp lệ.`
        );
        return;
      }
    }

    if (changedRows.length === 0) {
      setError("Chưa có khoản thu nào thay đổi.");
      return;
    }

    const payload = {
      feeId: fee.feeId,
      items: changedRows.map(row => ({
        apartmentFeeId: row.apartmentFeeId,
        amountDue: Number(amounts[row.apartmentFeeId]),
        expectedAmount: row.amountDue,
      })),
    };

    if (!window.confirm(
      `Xác nhận cập nhật ${payload.items.length} khoản thu?`
    )) {
      return;
    }

    setSaving(true);

    try {
      const result = await bulkUpdateUtilityFees(payload);
      onSaved(result);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalDialog
      title="Nhập hóa đơn hàng loạt"
      className="bulk-utility-dialog"
      busy={saving}
      onDismiss={onCancel}
    >
      <form className="fee-form" onSubmit={submit}>

        <div className="fee-grid">
          <label>
            Loại phí
            <input readOnly value={fee.feeName} />
          </label>

          <label>
            Kỳ thu
            <input readOnly value={period(fee.feePeriod)} />
          </label>
        </div>

        <div className="bulk-summary">
          <div>
            <small>Tổng căn hộ</small>
            <strong>{rows.length}</strong>
          </div>

          <div>
            <small>Đã nhập hóa đơn</small>
            <strong>{rows.length - missingCount}</strong>
          </div>

          <div>
            <small>Chưa nhập</small>
            <strong>{missingCount}</strong>
          </div>

          <div>
            <small>Đang thay đổi</small>
            <strong>{changedRows.length}</strong>
          </div>
        </div>

        <div className="fee-actions bulk-toolbar">

          <input
            type="search"
            placeholder="Tìm mã căn hộ..."
            value={keyword}
            disabled={saving}
            onChange={e => setKeyword(e.target.value)}
          />

          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={() => setOnlyMissing(!onlyMissing)}
          >
            {onlyMissing
              ? "Hiện tất cả"
              : "Chỉ hiện chưa nhập"}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={() => setShowPaste(!showPaste)}
          >
            Dán từ Excel
          </button>

        </div>

        {showPaste && (
          <div className="bulk-paste">

            <p>
              Sao chép 2 cột mã căn hộ và số tiền
              từ Excel, không bao gồm tiêu đề.
            </p>

            <textarea
              rows={5}
              value={excelText}
              disabled={saving}
              placeholder={"A101\t850000\nA102\t1250000"}
              onChange={e => setExcelText(e.target.value)}
            />

            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={applyExcelData}
            >
              Áp dụng vào bảng
            </button>

          </div>
        )}

        <div className="table-responsive bulk-table-container">
          <table className="data-table fee-table bulk-table">

            <thead>
              <tr>
                <th>STT</th>
                <th>Căn hộ</th>
                <th>Số tiền (VND)</th>
                <th>Tình trạng nhập liệu</th>
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((row, index) => {

                const value = amounts[row.apartmentFeeId];

                return (
                  <tr key={row.apartmentFeeId}>

                    <td>{index + 1}</td>

                    <td>{row.apartmentNumber}</td>

                    <td>
                      <input
                        type="number"
                        min="0"
                        max={MAX_AMOUNT}
                        step="0.01"
                        placeholder="Chưa nhập"
                        value={value}
                        disabled={
                          saving || !row.editableAmount
                        }
                        onChange={e =>
                          changeAmount(
                            row.apartmentFeeId,
                            e.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      {!row.editableAmount
                        ? "Đã phát sinh thanh toán"
                        : value === ""
                          ? "Chưa nhập"
                          : "Đã nhập"}
                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>

          {visibleRows.length === 0 && (
            <p className="state-box">
              Không có căn hộ phù hợp.
            </p>
          )}
        </div>

        <div className="bulk-total">
          Tổng tiền: <strong>{money(total)}</strong>
        </div>

        {error && (
          <p className="fee-error" role="alert">
            {error}
          </p>
        )}

        <div className="fee-actions">

          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={onCancel}
          >
            Hủy
          </button>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving || changedRows.length === 0}
          >
            {saving
              ? "Đang lưu..."
              : `Lưu ${changedRows.length} khoản thu`}
          </button>

        </div>

      </form>
    </ModalDialog>
  );
}