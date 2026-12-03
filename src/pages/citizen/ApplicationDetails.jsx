import { statusLabel, statusTone, formatDate, REVIEW_FINISHED } from "./applicationLabels";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getApplication } from "../../api/applications";
import { displayAnswer, visibleFields } from "../../components/form/schemaUtils";


const ACTION_LABELS = {
  SUBMIT: "Submitted",
  APPROVE: "Approved",
  REJECT: "Rejected",
  RETURN: "Returned for changes",
    REVERTED: "Returned for changes",
};

// Never show staff names or internal roles to citizens.
const WHO = { CITIZEN: "You", OFFICER: "Ministry officer", ADMIN: "Ministry approver" };

function actionLabel(action) {
  return ACTION_LABELS[action] ?? action.charAt(0) + action.slice(1).toLowerCase().replace(/_/g, " ");
}

// Where each workflow step stands: done, current, upcoming or stopped.
function formatSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

// The names and sizes of a list of uploaded documents.
function DocList({ docs }) {
  if (docs.length === 0) return "Not uploaded";
  return (
    <ul className="doc-list">
      {docs.map((doc) => (
        <li key={doc.id}>
          {doc.originalName} <span className="field-hint">({formatSize(doc.sizeBytes)})</span>
        </li>
      ))}
    </ul>
  );
}
function stepState(step, app) {
    if (REVIEW_FINISHED.includes(app.status)) return "done";
  if (step.stepOrder < app.currentStep) return "done";
  if (step.stepOrder === app.currentStep) return app.status === "REJECTED" ? "stopped" : "current";
  return "upcoming";
}

export default function ApplicationDetails() {
  const { referenceNo } = useParams();
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getApplication(referenceNo).then(setApp).catch(setError);
  }, [referenceNo]);

  if (error?.status === 404) {
    return (
      <section className="narrow">
        <h1>Application not found</h1>
        <p className="lead">There’s no application of yours with this reference number.</p>
        <Link to="/my-applications" className="btn">See my applications</Link>
      </section>
    );
  }

  if (error) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>This application couldn’t load.</strong> {error.message}
      </div>
    );
  }

  if (!app) return <p className="status">Loading application…</p>;

  const history = [...(app.history ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const latestComment = history.find((h) => h.comment);
  const steps = [...(app.workflowSteps ?? [])].sort((a, b) => a.stepOrder - b.stepOrder);
  const schemaSteps = app.service.formSchema?.steps ?? [];
  // Files the citizen uploaded (not ones the ministry generates, like invoices or permits).
  const uploads = (app.documents ?? []).filter((d) => !d.kind || d.kind === "UPLOAD");
  // Uploads that don't belong to a field on this form, e.g. reused from an artist registration.
  const fieldNames = new Set(schemaSteps.flatMap((s) => s.fields).map((f) => f.name));
  const otherDocs = uploads.filter((d) => !fieldNames.has(d.fieldName));
  return (
    <section className="app-detail">
      <p><Link to="/my-applications">← My applications</Link></p>
      <h1>{app.service.name}</h1>
      <div className="app-detail__meta">
        <span className={`status-badge--${statusTone(app.status)}`}>{statusLabel(app.status)}</span>
        <span>{app.referenceNo}</span>
        <span>Applied {formatDate(app.createdAt)}</span>
      </div>

      {app.status === "RETURNED" && latestComment && (
        <div className="notice notice--error" role="status">
          <strong>The ministry needs more from you.</strong> {latestComment.comment}
        </div>
      )}
          {(app.status === "REVERTED" || app.status === "RETURNED") && latestComment && (
        <div className="notice notice--error" role="status">
          <strong>Reason:</strong> {latestComment.comment}
        </div>
      )}

      {steps.length > 0 && (
        <>
          <h2>Progress</h2>
          <ol className="tracker">
            {steps.map((step) => {
              const state = stepState(step, app);
              return (
                <li key={step.id} className={`tracker__step tracker__step--${state}`}>
                  <span className="tracker__name">{step.name}</span>
                  <span className="tracker__state">
                    {{ done: "Done", current: "In progress", upcoming: "Not started", stopped: "Stopped" }[state]}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {history.length > 0 && (
        <>
          <h2>History</h2>
          <ul className="timeline">
            {history.map((entry, i) => (
              <li key={i} className="timeline__item">
                <span className="timeline__what">{actionLabel(entry.action)}</span>
                <span className="timeline__when">
                  {WHO[entry.actor?.role] ?? "The ministry"} · {formatDate(entry.createdAt)}
                </span>
                {entry.comment && <p className="timeline__comment">“{entry.comment}”</p>}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Your answers</h2>
      <div className="review">
        {schemaSteps.map((step) => (
          <section className="review-card" key={step.id}>
            <h3>{step.title}</h3>
            <dl>
                    {visibleFields(step, app.formData).map((field) => (
                <div className="review-row" key={field.name}>
                  <dt>{field.label}</dt>
                                  <dd>
                    {field.type === "file"
                      ? <DocList docs={uploads.filter((d) => d.fieldName === field.name)} />
                      : displayAnswer(field, app.formData[field.name])}
                  </dd>
                </div>
              ))}
            </dl>
                  {otherDocs.length > 0 && (
        <>
          <h2>Other documents included</h2>
          <p className="field-hint">From your earlier applications, like your artist registration.</p>
          <DocList docs={otherDocs} />
        </>
      )}
          </section>
        ))}
      </div>
    </section>
  );
}