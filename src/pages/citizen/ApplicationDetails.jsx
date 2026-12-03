import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getApplication } from "../../api/applications";
import { downloadDocument } from "../../api/documents";
import { mockPay } from "../../api/payments";
import { displayAnswer, visibleFields } from "../../components/form/schemaUtils";
import { statusLabel, statusTone, formatDate, REVIEW_FINISHED } from "./applicationLabels";

// History actions from the backend (API.md, D7). Unknown ones fall back to readable text.
const ACTION_LABELS = {
  SUBMITTED: "Submitted",
  ASSIGNED: "Assigned to an officer",
  STEP_APPROVED: "Passed a review step",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  RETURNED: "Returned for changes",
  RESUBMITTED: "Resubmitted with changes",
  REVERTED: "Returned for changes",
};

// Never show staff names or internal roles to citizens.
const WHO = { CITIZEN: "You", OFFICER: "Ministry officer", ADMIN: "Ministry approver" };

// Documents the ministry generates (D10), in plain words.
const KIND_LABELS = {
  GS1: "Your signed application form",
  GS2: "Notice from the ministry",
  GS3: "Your permit or certificate",
  LETTER: "Decision letter",
  INVOICE: "Invoice",
  RECEIPT: "Receipt",
};

function actionLabel(action) {
  return ACTION_LABELS[action] ?? action.charAt(0) + action.slice(1).toLowerCase().replace(/_/g, " ");
}

function formatSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

function kwacha(amount) {
  return `K${Number(amount).toFixed(2)}`;
}

// Where each workflow step stands: done, current, upcoming or stopped.
function stepState(step, app) {
  if (REVIEW_FINISHED.includes(app.status)) return "done";
  if (step.stepOrder < app.currentStep) return "done";
  if (step.stepOrder === app.currentStep) return app.status === "REJECTED" ? "stopped" : "current";
  return "upcoming";
}

// A list of documents, each with a Download button.
function DocList({ docs, label = (doc) => doc.originalName, empty = "Not uploaded" }) {
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  if (docs.length === 0) return empty;

  async function handleDownload(doc) {
    setError("");
    setBusyId(doc.id);
    try {
      await downloadDocument(doc);
    } catch (err) {
      setError(`“${doc.originalName}” couldn’t download. ${err.message}`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <ul className="doc-list">
        {docs.map((doc) => (
          <li key={doc.id} className="doc-list__item">
            <span>
              {label(doc)} <span className="field-hint">({formatSize(doc.sizeBytes)})</span>
            </span>
            <button type="button" className="link-btn" onClick={() => handleDownload(doc)} disabled={busyId === doc.id}>
              {busyId === doc.id ? "Downloading…" : "Download"}
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="field-error">{error}</p>}
    </>
  );
}

// The invoice to pay, or the receipt once paid (A3: payment comes after an officer approves).
function PaymentCard({ app, onPaid }) {
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const payments = app.payments ?? [];
  const pending = payments.find((p) => p.status === "PENDING");
  const paid = payments.find((p) => p.status === "PAID");
  const refunded = payments.find((p) => p.status === "REFUNDED");

  async function handlePay() {
    setError("");
    setPaying(true);
    try {
      await mockPay(pending.id);
      await onPaid();
    } catch (err) {
      setError(err.message);
      setPaying(false);
    }
  }

  if (app.status === "PENDING_PAYMENT" && pending) {
    return (
      <section className="pay-card">
        <h2>Payment due</h2>
        <p>Your application has been approved for payment.</p>
        <dl>
          <div className="review-row"><dt>Amount</dt><dd>{kwacha(pending.amount)}</dd></div>
          <div className="review-row"><dt>Invoice number</dt><dd>{pending.invoiceNo}</dd></div>
        </dl>
        {error && (
          <div className="notice notice--error" role="alert">
            <strong>The payment didn’t go through.</strong> {error}
          </div>
        )}
        <button type="button" className="btn" onClick={handlePay} disabled={paying}>
          {paying ? "Paying…" : `Pay ${kwacha(pending.amount)}`}
        </button>
        <p className="field-hint">Test payment: no real money is taken.</p>
      </section>
    );
  }

  if (app.status === "APPROVED_FOR_PAYMENT") {
    return <div className="notice">Your invoice is being prepared. Refresh this page in a moment to pay.</div>;
  }

  if (paid) {
    return (
      <div className="notice">
        <strong>Paid {kwacha(paid.amount)}</strong> on {formatDate(paid.paidAt)}. Receipt {paid.receiptNo}.
      </div>
    );
  }

  if (refunded) {
    return <div className="notice"><strong>Refunded {kwacha(refunded.amount)}.</strong></div>;
  }

  return null;
}

export default function ApplicationDetails() {
  const { referenceNo } = useParams();
  const location = useLocation();
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => getApplication(referenceNo).then(setApp).catch(setError), [referenceNo]);

  useEffect(() => {
    load();
  }, [load]);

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
  const latestComment = history.find((h) => h.comment && h.actor?.role !== "CITIZEN");
  const steps = [...(app.workflowSteps ?? [])].sort((a, b) => a.stepOrder - b.stepOrder);
  const schemaSteps = app.service.formSchema?.steps ?? [];
  const documents = app.documents ?? [];
  // Files the citizen uploaded, and the PDFs the ministry made (application form, letters, invoice…)
  const uploads = documents.filter((d) => !d.kind || d.kind === "UPLOAD");
  const fromMinistry = documents
    .filter((d) => d.kind && d.kind !== "UPLOAD")
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  // Uploads that don't belong to a field on this form, e.g. reused from an artist registration.
  const fieldNames = new Set(schemaSteps.flatMap((s) => s.fields).map((f) => f.name));
  const otherDocs = uploads.filter((d) => !fieldNames.has(d.fieldName));
  const returned = app.status === "REVERTED" || app.status === "RETURNED";

  return (
    <section className="app-detail">
      <p><Link to="/my-applications">← My applications</Link></p>
      <h1>{app.service.name}</h1>
      <div className="app-detail__meta">
        <span className={`status-badge status-badge--${statusTone(app.status)}`}>{statusLabel(app.status)}</span>
        <span>{app.referenceNo}</span>
        <span>Applied {formatDate(app.createdAt)}</span>
      </div>

      {location.state?.resubmitted && (
        <div className="notice" role="status">
          <strong>Application resubmitted.</strong> It’s back with the ministry for review.
        </div>
      )}
      {returned && latestComment && (
        <div className="notice notice--error" role="status">
          <strong>The ministry needs more from you.</strong> {latestComment.comment}
        </div>
      )}
      {app.status === "REVERTED" && (
        <p>
          <Link to={`/my-applications/${app.referenceNo}/resubmit`} className="btn">Fix and resubmit</Link>
        </p>
      )}
      {app.status === "REJECTED" && latestComment && (
        <div className="notice notice--error" role="status">
          <strong>Reason:</strong> {latestComment.comment}
        </div>
      )}

      <PaymentCard app={app} onPaid={load} />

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

      {fromMinistry.length > 0 && (
        <>
          <h2>From the ministry</h2>
          <DocList docs={fromMinistry} label={(doc) => KIND_LABELS[doc.kind] ?? doc.originalName} />
        </>
      )}

      {history.length > 0 && (
        <>
          <h2>History</h2>
          <ul className="timeline">
            {history.map((entry) => (
              <li key={entry.id} className="timeline__item">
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
          </section>
        ))}
      </div>

      {otherDocs.length > 0 && (
        <>
          <h2>Other documents included</h2>
          <p className="field-hint">From your earlier applications, like your artist registration.</p>
          <DocList docs={otherDocs} />
        </>
      )}
    </section>
  );
}
