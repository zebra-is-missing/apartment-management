import { useId, useState } from "react";
import ModalDialog from "../../../components/ui/ModalDialog";
import PaymentIcon from "../../payment/components/PaymentIcon";
import useRemote from "../../payment/hooks/useRemote";
import { residentApi } from "../api/residentApi";
import "./ResidenceDeclarations.css";

const residence = "TEMPORARY_RESIDENCE";
const absence = "TEMPORARY_ABSENCE";
const declarationTypes = {
  [residence]: { label: "Tạm trú", addressField: "permanentAddress", addressLabel: "Địa chỉ thường trú" },
  [absence]: { label: "Tạm vắng", addressField: "destinationAddress", addressLabel: "Địa chỉ nơi đến" },
};
const todayInVietnam = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
});
const listDeclarations = ({ residentId }, options) => residentApi.listDeclarations(residentId, options);

function displayDate(date) {
  return dateFormatter.format(new Date(date));
}

function declarationStatus(record, today) {
  if (record.startDate > today) return { label: "Sắp có hiệu lực", style: "upcoming" };
  if (record.endDate && record.endDate < today) return { label: "Đã kết thúc", style: "ended" };
  return { label: "Đang hiệu lực", style: "active" };
}

function DeclarationForm({ record, busy, error, onDismiss, onSave }) {
  const formId = useId();
  const [type, setType] = useState(record.type ?? residence);
  const [startDate, setStartDate] = useState(record.startDate ?? "");

  return (
    <ModalDialog
      title={record.id ? "Sửa khai báo" : "Thêm khai báo"}
      className="declaration-dialog"
      busy={busy}
      onDismiss={onDismiss}
      footer={<div className="declaration-dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={onDismiss} disabled={busy}>Hủy</button>
        <button type="submit" form={formId} className="btn btn-primary" disabled={busy}>
          {busy ? "Đang lưu…" : "Lưu khai báo"}
        </button>
      </div>}
    >
      <form id={formId} onSubmit={onSave} aria-busy={busy}>
        <fieldset className="declaration-fields" disabled={busy}>
          <label className="declaration-field declaration-field-full">
            Loại khai báo
            <select name="type" value={type} onChange={(event) => setType(event.target.value)}>
              {Object.entries(declarationTypes).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="declaration-field">
            Ngày bắt đầu
            <input type="date" name="startDate" required defaultValue={record.startDate ?? ""}
              onInput={(event) => setStartDate(event.currentTarget.value)} />
          </label>
          <label className="declaration-field">
            Ngày kết thúc <small>Không bắt buộc</small>
            <input type="date" name="endDate" min={startDate || undefined} defaultValue={record.endDate ?? ""} />
          </label>
          {Object.entries(declarationTypes).map(([value, field]) => (
            <label key={value} className="declaration-field declaration-field-full" hidden={type !== value}>
              {field.addressLabel}
              <textarea name={field.addressField} rows={2} required maxLength={500}
                disabled={type !== value} defaultValue={record[field.addressField] ?? ""} />
            </label>
          ))}
          <label className="declaration-field declaration-field-full">
            Lý do <small>Không bắt buộc</small>
            <textarea name="reason" rows={2} maxLength={1000} defaultValue={record.reason ?? ""} />
          </label>
        </fieldset>
        {error && <p className="alert alert-error declaration-message" role="alert">{error}</p>}
      </form>
    </ModalDialog>
  );
}

export default function ResidenceDeclarations({ residentId, isAdmin }) {
  const titleId = useId();
  const { data, loading, error, reload } = useRemote(listDeclarations, { residentId });
  const [filter, setFilter] = useState("");
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const today = todayInVietnam.format(new Date());
  const records = data ?? [];
  const visibleRecords = filter ? records.filter((record) => record.type === filter) : records;

  function openDialog(mode, record = {}) {
    setActionError("");
    setFeedback("");
    setDialog({ mode, record });
  }

  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (fields.endDate && fields.endDate < fields.startDate) {
      setActionError("Ngày kết thúc phải từ ngày bắt đầu trở đi.");
      event.currentTarget.elements.namedItem("endDate")?.focus();
      return;
    }
    const { addressField, addressLabel } = declarationTypes[fields.type];
    fields[addressField] = fields[addressField].trim();
    if (!fields[addressField]) {
      setActionError(`Vui lòng nhập ${addressLabel.toLowerCase()}.`);
      event.currentTarget.elements.namedItem(addressField)?.focus();
      return;
    }
    setActionError("");
    setBusy(true);
    try {
      await residentApi.saveDeclaration(residentId, dialog.record.id, {
        ...fields,
        endDate: fields.endDate || null,
        reason: fields.reason.trim() || null,
      });
      setFeedback(dialog.record.id ? "Đã lưu thay đổi." : "Đã thêm khai báo.");
      setFilter((current) => current && fields.type);
      setDialog(null);
      reload();
    } catch (err) {
      setActionError(err.message || "Không thể lưu khai báo.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setActionError("");
    setBusy(true);
    try {
      await residentApi.removeDeclaration(residentId, dialog.record.id);
      setDialog(null);
      setFeedback("Đã xóa khai báo.");
      reload();
    } catch (err) {
      setActionError(err.message || "Không thể xóa khai báo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface residence-declarations" aria-labelledby={titleId}>
      <div className="surface-heading declaration-heading">
        <div className="declaration-title">
          <span className="fee-icon tone-purple"><PaymentIcon name="clipboard" /></span>
          <h3 id={titleId}>Khai báo tạm trú, tạm vắng</h3>
        </div>
        {isAdmin && <button type="button" className="btn btn-primary" onClick={() => openDialog("edit")}>
          Thêm khai báo
        </button>}
      </div>
      <div className="declaration-content">
        {feedback && <p className="alert alert-success declaration-message" role="status">{feedback}</p>}
        {(records.length > 0 || filter) && <div className="declaration-toolbar">
          <label className="declaration-filter">
            Loại khai báo
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">Tất cả</option>
              {Object.entries(declarationTypes).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          {data && <span>{visibleRecords.length} khai báo</span>}
        </div>}
        {loading && <p className="state-box" role="status">Đang tải khai báo…</p>}
        {error && <div className="state-box" role="alert">
          {error} <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>Thử lại</button>
        </div>}
        {data && visibleRecords.length === 0 && <p className="state-box">
          {filter ? "Chưa có khai báo thuộc loại này." : "Cư dân này chưa có khai báo."}
        </p>}
        {visibleRecords.length > 0 && <ul className="declaration-list">
          {visibleRecords.map((record) => {
            const { label, addressLabel, addressField } = declarationTypes[record.type];
            const status = declarationStatus(record, today);
            return (
              <li key={record.id} className="declaration-card">
                <div className="declaration-card-header">
                  <div className="declaration-card-title">
                    <h4>{label}</h4>
                    <span className={`declaration-status declaration-status--${status.style}`}>{status.label}</span>
                  </div>
                  {isAdmin && <div className="declaration-card-actions">
                    <button type="button" className="btn btn-secondary btn-sm"
                      onClick={() => openDialog("edit", record)}>Sửa</button>
                    <button type="button" className="btn btn-secondary btn-sm declaration-delete"
                      onClick={() => openDialog("delete", record)}>Xóa</button>
                  </div>}
                </div>
                <dl className="declaration-details">
                  <div><dt>Thời hạn</dt><dd>
                    <time dateTime={record.startDate}>{displayDate(record.startDate)}</time>
                    {record.endDate ? <> – <time dateTime={record.endDate}>{displayDate(record.endDate)}</time></>
                      : <small>Chưa có ngày kết thúc</small>}
                  </dd></div>
                  <div><dt>{addressLabel}</dt><dd>{record[addressField] || "—"}</dd></div>
                  <div><dt>Lý do</dt><dd>{record.reason || "—"}</dd></div>
                </dl>
              </li>
            );
          })}
        </ul>}
      </div>
      {dialog?.mode === "edit" && <DeclarationForm record={dialog.record} busy={busy} error={actionError}
        onDismiss={() => setDialog(null)} onSave={save} />}
      {dialog?.mode === "delete" && <ModalDialog
        title="Xóa khai báo" busy={busy} onDismiss={() => setDialog(null)} className="declaration-dialog"
        footer={<div className="declaration-dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setDialog(null)} disabled={busy}>Hủy</button>
          <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
            {busy ? "Đang xóa…" : "Xóa khai báo"}
          </button>
        </div>}
      >
        <p className="declaration-confirmation">
          Xóa khai báo {declarationTypes[dialog.record.type].label.toLowerCase()} bắt đầu ngày {displayDate(dialog.record.startDate)}?
        </p>
        {actionError && <p className="alert alert-error declaration-message" role="alert">{actionError}</p>}
      </ModalDialog>}
    </section>
  );
}
