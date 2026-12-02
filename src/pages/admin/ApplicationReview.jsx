import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { assignCase, decideApplication, getApplication, getStaff } from "../../api/backOffice";
import { useAuth } from "../../context/AuthContext";
import AnswerList from "../../components/backoffice/AnswerList";
import StatusBadge from "../../components/backoffice/StatusBadge";
import { FINISHED_STATUSES, HISTORY_LABELS, OPEN_STATUSES, PAYMENT_STATUSES, STATUS_LABELS, formatDateTime, kwacha } from "../../components/backoffice/labels";

const ACTIONS = [
  { id: "APPROVE", label: "Approve", hint: "Moves it to the next approval step, or approves it if this is the last step." },
  { id: "RETURN", label: "Return for changes", hint: "Sends it back to the applicant. Say exactly what they need to fix." },
  { id: "REJECT", label: "Reject", hint: "Final. Give the reason the applicant will see." },
];

// Where each approval step stands: done, current or still to come.
function stepState(step, app) {
  // Every review step is done once a case reaches payment or issuance.
  if (PAYMENT_STATUSES.includes(app.status) || (FINISHED_STATUSES.includes(app.status) && app.status !== "REJECTED")) return "done";
  if (step.stepOrder < app.currentStep) return "done";
  if (step.stepOrder === app.currentStep && OPEN_STATUSES.includes(app.status)) return "current";
  return "todo";
}

// Administrators only: give the case to a case officer, or move it to another one (D6, changed 2 Dec).
function AssignPanel({ app, onAssigned }) {
  const [officers, setOfficers] = useState(null);
  const [officerId, setOfficerId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getStaff()
      .then((staff) => setOfficers(staff.filter((m) => m.role === "OFFICER" && !m.suspendedAt)))
      .catch((err) => setError(err.message));
  }, []);

  const current = app.assignedOfficer;
  const choices = (officers ?? []).filter((o) => o.id !== current?.id);

  async function handleAssign(e) {
    e.preventDefault();
    if (!officerId) return setError("Choose a case officer.");
    setSaving(true);
    setError("");
    try {
      onAssigned(await assignCase(app.id, Number(officerId)));
      setOfficerId("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={`panel assign ${current ? "" : "assign--needed"}`} onSubmit={handleAssign} noValidate>
      <h2>{current ? "Case officer" : "Assign this case"}</h2>
      {current
        ? <p className="assign__current"><strong>{current.name}</strong> is working on this case.</p>
        : <p className="muted">No case officer yet. Case officers only see cases assigned to them.</p>}

      {officers && choices.length === 0 ? (
        <p className="field-hint">
          {officers.length === 0 ? "There are no active case officers. Add one under Staff accounts." : "No other active case officers."}
        </p>
      ) : (
        <div className="input-row">
          <select
            className="input"
            aria-label="Case officer"
            value={officerId}
            onChange={(e) => { setOfficerId(e.target.value); setError(""); }}
            disabled={!officers}
          >
            <option value="">{officers ? "Choose a case officer…" : "Loading officers…"}</option>
            {choices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <button type="submit" className="btn btn--small" disabled={saving || !officers}>
            {saving ? "Saving…" : current ? "Reassign" : "Assign"}
          </button>
        </div>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  );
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
  const { user } = useAuth();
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
          {user.role === "ADMIN" && OPEN_STATUSES.includes(app.status) && (
            <AssignPanel
              app={app}
              onAssigned={(updated) => {
                setResult({ ref: referenceNo, app: updated, error: null });
                setFlash(`Assigned to ${updated.assignedOfficer?.name}. It’s now in their My cases.`);
              }}
            />
          )}
          {user.role !== "ADMIN" || !OPEN_STATUSES.includes(app.status) ? (
            app.assignedOfficer && <p className="field-hint assign__line">Case officer: <strong>{app.assignedOfficer.name}</strong></p>
          ) : null}
          {app.canAct && <DecisionPanel key={`${app.status}-${app.currentStep}`} app={app} onDecided={handleDecided} />}

          {!app.canAct && OPEN_STATUSES.includes(app.status) && app.step && (
            <div className="notice">
              {user.role !== "ADMIN" && !app.assignedOfficer
                ? "This case isn’t assigned yet. An administrator will assign it to a case officer. You can read it, but not act on it."
                : user.role !== "ADMIN" && app.assignedOfficer?.id !== user.id
                  ? `This case is assigned to ${app.assignedOfficer.name}. You can read it, but only they can act on it.`
                  : `This is waiting for ${app.step.roleRequired === "ADMIN" ? "an admin" : "an officer"} at “${app.step.name}”.`}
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
