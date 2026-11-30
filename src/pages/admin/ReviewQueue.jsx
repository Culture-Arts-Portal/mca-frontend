import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getQueue } from "../../api/backOffice";
import { getServices } from "../../api/services";
import StatusBadge from "../../components/backoffice/StatusBadge";
import { formatDate, waitingFor } from "../../components/backoffice/labels";

// The tabs above the table. "mine" uses canAct from the backend: steps this user's role may act on.
const VIEWS = [
  { id: "mine", label: "Waiting for me", statuses: ["SUBMITTED", "UNDER_REVIEW"] },
  { id: "open", label: "All open", statuses: ["SUBMITTED", "UNDER_REVIEW"] },
  { id: "done", label: "Finished", statuses: ["APPROVED", "REJECTED", "RETURNED"] },
];

export default function ReviewQueue() {
  const [viewId, setViewId] = useState("mine");
  const [service, setService] = useState("");
  const [services, setServices] = useState([]);
  // The answer is stored with the filters it was for, so we know when it's out of date (= loading).
  const [result, setResult] = useState({ key: null, rows: [], error: "" });

  const view = VIEWS.find((v) => v.id === viewId);
  const key = `${view.statuses.join(",")}|${service}`;
  const loading = result.key !== key;

  useEffect(() => {
    getServices().then(setServices).catch(() => setServices([]));
  }, []);

  useEffect(() => {
    let current = true; // ignore answers that arrive after the filters changed again
    getQueue({ statuses: view.statuses, service })
      .then((rows) => current && setResult({ key, rows, error: "" }))
      .catch((err) => current && setResult({ key, rows: [], error: err.message }));
    return () => { current = false; };
  }, [key, view.statuses, service]);

  const rows = viewId === "mine" ? result.rows.filter((r) => r.canAct) : result.rows;

  return (
    <section>
      <h1>Review queue</h1>
      <p className="lead">Applications are listed oldest first, so people are served in the order they applied.</p>

      <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="Which applications">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={v.id === viewId}
              className={`tab ${v.id === viewId ? "is-on" : ""}`}
              onClick={() => setViewId(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>

        <label className="toolbar__filter">
          <span>Service</span>
          <select className="input" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">All services</option>
            {services.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
      </div>

      {loading && <p className="status">Loading applications…</p>}

      {!loading && result.error && (
        <div className="notice notice--error" role="alert">
          <strong>The queue couldn’t load.</strong> {result.error}
        </div>
      )}

      {!loading && !result.error && rows.length === 0 && (
        <div className="notice">
          <strong>Nothing here.</strong>{" "}
          {viewId === "mine" ? "No applications are waiting for your role right now." : "No applications match these filters."}
        </div>
      )}

      {!loading && rows.length > 0 && (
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
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><Link to={`/staff/applications/${row.referenceNo}`} className="ref">{row.referenceNo}</Link></td>
                  <td>{row.service.name}</td>
                  <td>{row.applicant.name}</td>
                  <td>
                    {row.step ? `${row.step.order} of ${row.step.total}: ${row.step.name}` : "—"}
                    {row.canAct && <span className="you-tag">Your turn</span>}
                  </td>
                  <td><StatusBadge status={row.status} /></td>
                  <td>
                    {formatDate(row.createdAt)}
                    <span className="field-hint"> ({waitingFor(row.createdAt)})</span>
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
