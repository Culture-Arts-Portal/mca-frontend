import { statusLabel, statusTone, formatDate } from "./applicationLabels";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyApplications } from "../../api/applications";

const STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  RETURNED: "Returned to you",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

function statusLabel(status) {
  return STATUS_LABELS[status] ?? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function MyApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyApplications()
      .then(setApplications)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>My applications</h1>
      <p className="lead">Everything you’ve applied for, {user.name.split(" ")[0]}, newest first.</p>

      {error && (
        <div className="notice notice--error" role="alert">
          <strong>Your applications couldn’t load.</strong> {error}
        </div>
      )}

      {!error && applications === null && <p className="status">Loading your applications…</p>}

      {applications?.length === 0 && (
        <div className="notice">
          <strong>You haven’t applied for anything yet.</strong>{" "}
          <Link to="/services">Browse services</Link> to get started.
        </div>
      )}

      {applications?.length > 0 && (
        <ul className="app-list">
          {applications.map((app) => (
            <li key={app.id} className="app-item">
              <div>
                <h2 className="app-item__title">{app.service.name}</h2>
                <p className="app-item__meta">{app.referenceNo} · Applied {formatDate(app.createdAt)}</p>
              </div>
              <span className={`status-badge--${statusTone(app.status)}`}>{statusLabel(app.status)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}