import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import StatusBadge from "../../components/backoffice/StatusBadge";
import useCases from "../../components/backoffice/useCases";
import { FINISHED_STATUSES, OPEN_STATUSES, PAYMENT_STATUSES, ROLE_LABELS, SLA_DAYS, formatDate, isOverdue, waitingFor } from "../../components/backoffice/labels";

// /staff: the first page after signing in. "What is waiting for me, and what is late?"
export default function StaffHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { rows, loading, error, reload } = useCases();
  const isAdmin = user.role === "ADMIN";

  const open = rows.filter((r) => OPEN_STATUSES.includes(r.status));
  const mine = rows.filter((r) => r.canAct);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const closedThisMonth = rows.filter(
    (r) => FINISHED_STATUSES.includes(r.status) && new Date(r.updatedAt) >= monthStart
  );

  const unassigned = open.filter((r) => !r.assignedOfficer);

  const tiles = [
    ...(isAdmin ? [{ label: "Unassigned", value: unassigned.length, to: "/staff/cases?view=unassigned", icon: "⇢", warn: true }] : []),
    { label: "My open cases", value: mine.length, to: "/staff/cases?view=mine", icon: "◎" },
    { label: "Overdue (mine)", value: mine.filter(isOverdue).length, to: "/staff/cases?view=mine", icon: "⚠", warn: true },
    { label: "Overdue (all)", value: open.filter(isOverdue).length, to: "/staff/cases?view=open", icon: "⚠", warn: true },
    { label: "New, not started", value: rows.filter((r) => r.status === "SUBMITTED").length, to: "/staff/cases?view=open", icon: "✚" },
    { label: "In review", value: rows.filter((r) => r.status === "UNDER_REVIEW").length, to: "/staff/cases?view=open", icon: "↻" },
    { label: "Returned to applicant", value: rows.filter((r) => r.status === "REVERTED").length, to: "/staff/cases?view=returned", icon: "↩" },
    { label: "Payment stage", value: rows.filter((r) => PAYMENT_STATUSES.includes(r.status)).length, to: "/staff/cases?view=payment", icon: "K" },
    { label: "Closed this month", value: closedThisMonth.length, to: "/staff/cases?view=done", icon: "✓" },
  ];

  // Open cases per service, biggest first.
  const byService = Object.entries(
    open.reduce((acc, r) => ({ ...acc, [r.service.name]: (acc[r.service.name] ?? 0) + 1 }), {})
  ).sort((a, b) => b[1] - a[1]);

  return (
    <section className="staff-page">
      <header className="staff-page__head">
        <div>
          <h1>Home</h1>
          <p className="muted">
            Welcome, {user.name.split(" ")[0]}. You’re signed in as {ROLE_LABELS[user.role]?.toLowerCase()}.
          </p>
        </div>
        <button type="button" className="btn btn--small btn--ghost" onClick={reload} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="notice notice--error" role="alert"><strong>Cases couldn’t load.</strong> {error}</div>
      )}

      <div className="panel">
        <div className="panel__head">
          <h2>My work</h2>
          <span className="field-hint">Overdue = open for more than {SLA_DAYS} days</span>
        </div>
        <div className="work-tiles">
          {tiles.map((t) => (
            <Link key={t.label} to={t.to} className={`work-tile ${t.warn && t.value > 0 ? "work-tile--warn" : ""}`}>
              <span className="work-tile__icon" aria-hidden="true">{t.icon}</span>
              <span className="work-tile__value">{loading ? "…" : t.value}</span>
              <span className="work-tile__label">{t.label}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="home-grid">
        <div className="panel">
          <h2>Needs my attention</h2>
          {isAdmin && unassigned.length > 0 && (
            <p className="attention-note">
              <strong>{unassigned.length} case{unassigned.length === 1 ? "" : "s"}</strong> waiting for a case officer.{" "}
              <Link to="/staff/cases?view=unassigned">Assign them</Link>
            </p>
          )}
          {mine.length === 0 ? (
            <p className="muted">
              {isAdmin ? "Nothing at an admin step is waiting." : "No cases are assigned to you right now."}{" "}
              {open.length > 0 && <><Link to="/staff/cases?view=open">See all open cases</Link>.</>}
            </p>
          ) : (
            <ul className="attention">
              {mine.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link to={`/staff/applications/${r.referenceNo}`} className="ref">{r.referenceNo}</Link>
                  <span>{r.service.name} · {r.step?.name}</span>
                  <span className={isOverdue(r) ? "overdue-tag" : "field-hint"}>
                    {isOverdue(r)
                      ? `Overdue · ${waitingFor(r.createdAt)}`
                      : waitingFor(r.createdAt) === "Today" ? "Submitted today" : `Waiting ${waitingFor(r.createdAt)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel">
          <h2>Open cases by service</h2>
          {byService.length === 0 ? (
            <p className="muted">No open cases.</p>
          ) : (
            <ul className="plain-list count-list">
              {byService.map(([name, count]) => (
                <li key={name}><span>{name}</span><strong>{count}</strong></li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel__head">
          <h2>Pending cases</h2>
          <Link to="/staff/cases?view=open" className="btn btn--small btn--ghost">Open the case list</Link>
        </div>
        {open.length === 0 ? (
          <p className="muted">Nothing is open. New applications appear here as soon as they’re submitted.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">Service</th>
                  <th scope="col">Applicant</th>
                  <th scope="col">Stage</th>
                  <th scope="col">Status</th>
                  <th scope="col">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {open.slice(0, 8).map((r) => (
                  <tr
                    key={r.id}
                    className="row--link"
                    title="Double-click to open this case"
                    tabIndex={0}
                    onDoubleClick={() => navigate(`/staff/applications/${r.referenceNo}`)}
                    onKeyDown={(e) => { if (e.key === "Enter") navigate(`/staff/applications/${r.referenceNo}`); }}
                  >
                    <td><Link to={`/staff/applications/${r.referenceNo}`} className="ref">{r.referenceNo}</Link></td>
                    <td>{r.service.name}</td>
                    <td>{r.applicant.name}</td>
                    <td>{r.step ? `${r.step.order} of ${r.step.total}: ${r.step.name}` : "—"}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      {formatDate(r.createdAt)}
                      {isOverdue(r) && <span className="overdue-tag">Overdue</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="panel panel--split">
          <div>
            <h2>Statistics and services</h2>
            <p className="muted">Caseload and fees per service, and the forms citizens fill in.</p>
          </div>
          <div className="row-actions">
            <Link to="/admin" className="btn btn--small btn--ghost">Open statistics</Link>
            <Link to="/admin/services" className="btn btn--small btn--ghost">Manage services</Link>
          </div>
        </div>
      )}
    </section>
  );
}
