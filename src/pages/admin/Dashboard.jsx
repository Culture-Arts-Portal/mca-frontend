import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getStats } from "../../api/backOffice";
import StatusBadge from "../../components/backoffice/StatusBadge";
import { HISTORY_LABELS, STATUS_LABELS, formatDateTime, kwacha } from "../../components/backoffice/labels";

const SHOWN_STATUSES = ["SUBMITTED", "UNDER_REVIEW", "REVERTED", "APPROVED_FOR_PAYMENT", "PENDING_PAYMENT", "PAYMENT_PAID", "APPROVED_FOR_ISSUANCE", "PERMIT_ISSUED", "REJECTED"];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStats().then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>The dashboard couldn’t load.</strong> {error}
      </div>
    );
  }
  if (!stats) return <p className="status">Loading dashboard…</p>;

  return (
    <section className="staff-page">
      <header className="staff-page__head">
        <div>
          <h1>Statistics</h1>
          <p className="muted">How the ministry’s e-services are doing right now.</p>
        </div>
      </header>

      <div className="tiles">
        <div className="tile">
          <span className="tile__label">All applications</span>
          <span className="tile__value">{stats.total}</span>
        </div>
        <Link to="/staff/cases?view=open" className="tile tile--link">
          <span className="tile__label">Waiting for a decision</span>
          <span className="tile__value">{stats.open}</span>
        </Link>
        <Link to="/staff/cases?view=unassigned" className={`tile tile--link ${stats.unassigned > 0 ? "tile--warn" : ""}`}>
          <span className="tile__label">Waiting for a case officer</span>
          <span className="tile__value">{stats.unassigned ?? 0}</span>
        </Link>
        <div className={`tile ${stats.overdue > 0 ? "tile--warn" : ""}`}>
          <span className="tile__label">Waiting over {stats.slaDays} days</span>
          <span className="tile__value">{stats.overdue}</span>
        </div>
        <div className="tile">
          <span className="tile__label">Fees paid / pending</span>
          <span className="tile__value tile__value--small">{kwacha(stats.fees.PAID)} / {kwacha(stats.fees.PENDING)}</span>
        </div>
      </div>

      <h2>By service</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Service</th>
              {SHOWN_STATUSES.map((s) => <th key={s} scope="col" className="num">{STATUS_LABELS[s]}</th>)}
              <th scope="col" className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {stats.byService.map((svc) => (
              <tr key={svc.id}>
                <td>
                  {svc.name}
                  {!svc.isPublished && <span className="you-tag you-tag--muted">Not published</span>}
                </td>
                {SHOWN_STATUSES.map((s) => <td key={s} className="num">{svc.counts[s]}</td>)}
                <td className="num"><strong>{svc.total}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Recent activity</h2>
      {stats.recentActivity.length === 0 ? (
        <p className="status">Nothing has happened yet.</p>
      ) : (
        <ul className="activity">
          {stats.recentActivity.map((a) => (
            <li key={a.id}>
              <Link to={`/staff/applications/${a.referenceNo}`} className="ref">{a.referenceNo}</Link>
              <span>{a.action === "SUBMITTED" ? "Submitted" : HISTORY_LABELS[a.action] ?? a.action} by {a.actor.name}</span>
              <span className="field-hint">{a.serviceName} · {formatDateTime(a.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="field-hint legend">
        Status colours: {SHOWN_STATUSES.map((s) => <StatusBadge key={s} status={s} />)}
      </p>
    </section>
  );
}
