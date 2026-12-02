import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getServices } from "../../api/services";
import StatusBadge from "../../components/backoffice/StatusBadge";
import useCases from "../../components/backoffice/useCases";
import { formatDate, isOverdue, viewsFor, waitingFor } from "../../components/backoffice/labels";

// /staff/cases?view=mine|open|returned|done: the case lists from the sidebar.
// All cases load once (useCases); the tabs, counts and search just filter them in the browser.
export default function ReviewQueue() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user.role === "ADMIN";
  const views = viewsFor(user.role);   // administrators also get "Unassigned"
  const [params, setParams] = useSearchParams();
  const viewId = views.some((v) => v.id === params.get("view")) ? params.get("view") : "mine";
  const view = views.find((v) => v.id === viewId);

  const [service, setService] = useState("");
  const [search, setSearch] = useState("");
  const [services, setServices] = useState([]);
  const { rows, loading, error, reload } = useCases(service);

  useEffect(() => {
    getServices().then(setServices).catch(() => setServices([]));
  }, []);

  // Search by reference number or applicant name, e.g. when an applicant phones in.
  const term = search.trim().toLowerCase();
  const matchesSearch = (r) =>
    !term || r.referenceNo.toLowerCase().includes(term) || r.applicant.name.toLowerCase().includes(term);

  const shown = rows.filter(view.match).filter(matchesSearch);
  // Open work: oldest first (fair queue). Finished work: most recently changed first.
  if (["done", "returned", "payment"].includes(viewId)) shown.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return (
    <section className="staff-page">
      <header className="staff-page__head">
        <div>
          <h1>{view.label}</h1>
          <p className="muted">
            {!isAdmin && viewId !== "mine" && "You can open every case, but only act on the ones in My cases. "}
            {["mine", "open", "unassigned"].includes(viewId) ? "Oldest first, so people are served in the order they applied." : "Most recently updated first."}
          </p>
        </div>
        <button type="button" className="btn btn--small btn--ghost" onClick={reload} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <div className="tabs" role="tablist" aria-label="Case lists">
        {views.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={v.id === viewId}
            className={`tab ${v.id === viewId ? "is-on" : ""}`}
            onClick={() => setParams({ view: v.id })}
          >
            {v.label} <span className="tab__count">{loading ? "…" : rows.filter(v.match).length}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <label className="toolbar__filter toolbar__filter--grow">
          <span>Search</span>
          <input
            className="input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Reference number or applicant name"
          />
        </label>
        <label className="toolbar__filter">
          <span>Service</span>
          <select className="input" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">All services</option>
            {services.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
      </div>

      {loading && <p className="status">Loading cases…</p>}

      {!loading && error && (
        <div className="notice notice--error" role="alert"><strong>Cases couldn’t load.</strong> {error}</div>
      )}

      {!loading && !error && shown.length === 0 && (
        <div className="notice">
          <strong>Nothing here.</strong> {term ? `No cases match “${search.trim()}”.` : view.empty}
        </div>
      )}

      {!loading && shown.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Service</th>
                <th scope="col">Applicant</th>
                <th scope="col">Stage</th>
                <th scope="col">Case officer</th>
                <th scope="col">Status</th>
                <th scope="col">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr
                  key={row.id}
                  className={`row--link ${isOverdue(row) ? "row--overdue" : ""}`}
                  title="Double-click to open this case"
                  tabIndex={0}
                  onDoubleClick={() => navigate(`/staff/applications/${row.referenceNo}`)}
                  onKeyDown={(e) => { if (e.key === "Enter") navigate(`/staff/applications/${row.referenceNo}`); }}
                >
                  <td><Link to={`/staff/applications/${row.referenceNo}`} className="ref">{row.referenceNo}</Link></td>
                  <td>{row.service.name}</td>
                  <td>{row.applicant.name}</td>
                  <td>
                    {row.step ? `${row.step.order} of ${row.step.total}: ${row.step.name}` : "—"}
                    {row.canAct && <span className="you-tag">Your turn</span>}
                  </td>
                  <td>{row.assignedOfficer?.name ?? <span className="unassigned-tag">Unassigned</span>}</td>
                  <td><StatusBadge status={row.status} /></td>
                  <td>
                    {formatDate(row.createdAt)}
                    {isOverdue(row)
                      ? <span className="overdue-tag">Overdue · {waitingFor(row.createdAt)}</span>
                      : <span className="field-hint"> ({waitingFor(row.createdAt)})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
