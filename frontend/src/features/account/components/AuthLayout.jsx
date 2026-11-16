
import { Link } from "react-router-dom";
import PaymentIcon from "../../payment/components/PaymentIcon";
import "./AuthLayout.css";

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-brand">
          <span className="brand-emblem">
            <PaymentIcon name="building" size={26} />
          </span>
          <span>
            <strong>BlueMoon</strong>
            <small>Residence Management</small>
          </span>
        </Link>

        <div className="auth-heading">
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        {children}
      </div>
    </div>
  );
}
