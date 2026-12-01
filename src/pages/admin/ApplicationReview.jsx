import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { decideApplication, getApplication } from "../../api/backOffice";
import AnswerList from "../../components/backoffice/AnswerList";
import StatusBadge from "../../components/backoffice/StatusBadge";
import { HISTORY_LABELS, OPEN_STATUSES, STATUS_LABELS, formatDateTime, kwacha } from "../../components/backoffice/labels";

const ACTIONS = [
  { id: "APPROVE", label: "Approve", hint: "Moves it to the next approval step, or approves it if this is the last step." },
  { id: "RETURN", label: "Return for changes", hint: "Sends it back to the applicant. Say exactly what they need to fix." },
  { id: "REJECT", label: "Reject", hint: "Final. Give the reason the applicant will see." },
];

// Where each approval step stands: done, current or still to come.
function stepState(step, app) {
  if (app.status === "APPROVED" || app.status === "ISSUED") return "done";
  if (step.stepOrder < app.currentStep) return "done";
  if (step.stepOrder === app.currentStep && OPEN_STATUSES.includes(app.status)) return "current";
  return "todo";
}

function DecisionPanel({ app, onDecided }) {
  const [action, setAction] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const needsComment = action === "REJECT" || action === "RETURN";
  const chosen = ACTIONS.find((a) => a.id === action);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!action) return setError("Choose what to do with this application.");
    if (needsComment && !comment.trim()) return setError("Add a comment so the applicant knows why.");

    setSaving(true);
    setError("");
    try {
      const updated = await decideApplication(app.id, action, comment.trim());
      onDecided(updated, action);
    } catch (err) {
      setError(err.message); // e.g. 409 "Someone else just updated this application..."
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel decision" onSubmit={handleSubmit} noValidate>
      <h2>Your decision</h2>
      <p className="field-hint">Step {app.step.order} of {app.step.total}: {app.step.name}</p>

      <fieldset>
        <legend className="field-label">What do you want to do?</legend>
        <div className="choices">
          {ACTIONS.map((a) => (
            <label key={a.id} className={`choice choice--${a.id.toLowerCase()} ${action === a.id ? "is-on" : ""}`}>
              <input type="radio" name="action" value={a.id} checked={action === a.id} onChange={() => { setAction(a.id); setError(""); }} />
              {a.label}
            </label>
          ))}
        </div>
        {chosen && <p className="field-hint">{chosen.hint}</p>}
      </fieldset>

      <div className="field">
        <label htmlFor="comment">
          Comment {needsComment ? "" : <span className="optional">(optional)</span>}
        </label>
        <textarea
          id="comment"
          className="input input--area"
          rows={4}
          maxLength={1000}
          value={comment}
          onChange={(e) => { setComment(e.target.value); setError(""); }}
          placeholder={needsComment ? "e.g. Please upload the venue owner’s letter of consent." : "e.g. Venue and security plan checked."}
        />
        <p className="field-hint counter">{comment.length}/1000</p>
      </div>

      {error && <p className="field-error" role="alert">{error}</p>}

      <button type="submit" className={`btn btn--block ${action === "REJECT" ? "btn--danger" : ""}`} disabled={saving}>
        {saving ? "Saving…" : chosen ? `Confirm: ${chosen.label}` : "Confirm decision"}
      </button>
    </form>
  );
}

export default function ApplicationReview() {
  const { referenceNo } = useParams();
  const [result, setResult] = useState({ ref: null, app: null, error: null });
  const [flash, setFlash] = useState("");

  useEffect(() => {
    let current = true;
    getApplication(referenceNo)
      .then((app) => current && setResult({ ref: referenceNo, app, error: null }))
      .catch((error) => current && setResult({ ref: referenceNo, app: null, error }));
    return () => { current = false; };
  }, [referenceNo]);

  const { app, error } = result;

  if (result.ref !== referenceNo) return <p className="status">Loading application…</p>;

  if (error?.status === 404) {
    return (
      <section className="narrow">
        <h1>Application not found</h1>
        <p className="lead">There’s no application with the reference {referenceNo}.</p>
        <Link to="/staff/cases" className="btn">Back to the cases</Link>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <p><Link to="/staff/cases">← Cases</Link></p>
        <div className="notice notice--error" role="alert">
          <strong>This application couldn’t load.</strong> {error.message}
        </div>
      </section>
    );
  }

  function handleDecided(updated, action) {
    setResult({ ref: referenceNo, app: updated, error: null });
    const done = action === "APPROVE" && updated.status === "UNDER_REVIEW"
      ? `Step approved. It’s now with ${updated.step?.roleRequired === "ADMIN" ? "an admin" : "an officer"} for “${updated.step?.name}”.`
      : `Saved. The application is now: ${STATUS_LABELS[updated.status]}.`;
    setFlash(done);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const totalFees = app.payments.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <section>
      <p><Link to="/staff/cases">← Cases</Link></p>

      <header className="review-head">
        <div>
          <p className="dform__step">{app.service.name}</p>
          <h1>{app.referenceNo}</h1>
        </div>
        <StatusBadge status={app.status} />
      </header>

      {flash && <div className="notice notice--success" role="status">{flash}</div>}

      <ol className="stepper" aria-label="Approval steps">
        <li className="stepper__item is-done">
          <span className="stepper__dot" aria-hidden="true" />
          <span>Submitted<br /><small>{formatDateTime(app.createdAt)}</small></span>
        </li>
        {app.workflowSteps.map((step) => {
          const state = stepState(step, app);
          return (
            <li key={step.id} className={`stepper__item is-${state}`} aria-current={state === "current" ? "step" : undefined}>
              <span className="stepper__dot" aria-hidden="true" />
              <span>{step.name}<br /><small>{step.roleRequired === "ADMIN" ? "Admin" : "Officer"}</small></span>
            </li>
          );
        })}
      </ol>

      <div className="review-grid">
        <div className="review-main">
          <div className="panel">
            <h2>Applicant</h2>
            <dl className="facts facts--plain">
              <div><dt>Name</dt><dd>{app.applicant.name}</dd></div>
              <div><dt>Email</dt><dd>{app.applicant.email}</dd></div>
              <div><dt>Phone</dt><dd>{app.applicant.phone ?? "—"}</dd></div>
            </dl>
          </div>

          <div className="panel">
            <h2>Answers</h2>
            <AnswerList schema={app.service.formSchema} formData={app.formData} />
          </div>
        </div>

        <aside className="review-side">
          {app.canAct && <DecisionPanel key={`${app.status}-${app.currentStep}`} app={app} onDecided={handleDecided} />}

          {!app.canAct && OPEN_STATUSES.includes(app.status) && app.step && (
            <div className="notice">
              This is waiting for {app.step.roleRequired === "ADMIN" ? "an admin" : "an officer"} at “{app.step.name}”.
            </div>
          )}

          <div className="panel">
            <h2>Fees</h2>
            {app.payments.length === 0 ? (
              <p className="muted">No fee for this application.</p>
            ) : (
              <ul className="plain-list">
                {app.payments.map((p) => (
                  <li key={p.id}>
                    <strong>{kwacha(p.amount)}</strong> <span className={`pay pay--${p.status.toLowerCase()}`}>{p.status.toLowerCase()}</span>
                  </li>
                ))}
                {app.payments.length > 1 && <li>Total: {kwacha(totalFees)}</li>}
              </ul>
            )}
          </div>

          <div className="panel">
            <h2>History</h2>
            <ol className="timeline">
              {app.history.map((h) => (
                <li key={h.id}>
                  <strong>{HISTORY_LABELS[h.action] ?? h.action}</strong>
                  <span className="field-hint">{h.actor.name} · {formatDateTime(h.createdAt)}</span>
                  {h.comment && <blockquote>{h.comment}</blockquote>}
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
