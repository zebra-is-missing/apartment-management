import { useEffect, useId, useRef } from "react";
import "./ModalDialog.css";

export default function ModalDialog({ title, busy, onDismiss, children, footer, className = "" }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  function dismiss() {
    if (!busy) onDismiss();
  }

  return (
    <dialog
      ref={ref}
      className={`modal-card app-dialog ${className}`}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <header className="modal-header">
        <h3 id={titleId}>{title}</h3>
        <button type="button" className="icon-btn" aria-label="Đóng hộp thoại" onClick={dismiss} disabled={busy}>
          ×
        </button>
      </header>
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-footer">{footer}</footer>}
    </dialog>
  );
}
