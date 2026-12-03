import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { assignCase, decideApplication, getApplication, getDocumentFile, getStaff, verifyPayment } from "../../api/backOffice";
import { useAuth } from "../../context/AuthContext";
import AnswerList from "../../components/backoffice/AnswerList";
import { isVisible } from "../../components/form/schemaUtils";
import StatusBadge from "../../components/backoffice/StatusBadge";
import {
  FINISHED_STATUSES, HISTORY_LABELS, OPEN_STATUSES, PAYMENT_STATUSES, STATUS_LABELS, formatDateTime, hiddenFromStaff, kwacha, staffLabel, staffTitle,
} from "../../components/backoffice/labels";

// /staff/applications/:referenceNo: one case, shown as a series of pages.
//   Administrator: Assign (or Reassign) -> Applicant -> one page per part of the form -> Documents -> Decision
//   Case officer:                          Applicant -> one page per part of the form -> Documents -> Decision
// The page you're on is kept in the address (?page=...), so Refresh and the browser's Back button work.

// ---------- Small helpers ----------

// Where each approval step stands: done, current or still to come.
function stepState(step, app) {
  if (PAYMENT_STATUSES.includes(app.status) || (FINISHED_STATUSES.includes(app.status) && app.status !== "REJECTED")) return "done";
  if (step.stepOrder < app.currentStep) return "done";
  if (step.stepOrder === app.currentStep && OPEN_STATUSES.includes(app.status)) return "current";
  return "todo";
}

// What "Approve" does at this stage, in plain words (matches workflow.js in the backend).
function approveWording(app) {
  // After payment, the only way forward is issuance (workflow.js: PAYMENT_PAID -> APPROVED_FOR_ISSUANCE).
  if (app.status === "PAYMENT_PAID") {
    return { label: "Approve for issuance", hint: "The fee is paid and verified. The permit or certificate is issued." };
  }
  const steps = [...app.workflowSteps].sort((a, b) => a.stepOrder - b.stepOrder);
  const next = steps.find((s) => s.stepOrder > app.currentStep);
  if (next) {
    return next.roleRequired === "ADMIN"
      ? { label: "Approve and send to the administrator", hint: `It moves to “${next.name}”, where an administrator gives the final approval.` }
      : { label: `Approve and send to “${next.name}”`, hint: "It moves to the next review step." };
  }
  return Number(app.feeAmount) > 0
    ? { label: "Approve and request payment", hint: `Final approval. The applicant is asked to pay ${kwacha(app.feeAmount)} before the permit is issued.` }
    : { label: "Approve for issuance", hint: "Final approval. There is no fee, so it goes straight to issuance." };
}

// The list of pages for this case and this person.
function pagesFor(app, isAdmin) {
  const pages = [];
  if (isAdmin && OPEN_STATUSES.includes(app.status)) {
    pages.push({ id: "assign", label: app.assignedOfficer ? "Reassign" : "Assign" });
  }
  pages.push({ id: "applicant", label: "Applicant & case" });
  for (const step of app.service.formSchema?.steps ?? []) {
    // Files are shown on the Documents page, so a page only lists this part's other answers,
    // and only the ones this applicant was asked (showIf). Nothing left? No page.
    const schema = app.service.formSchema;
    const answers = step.fields.filter((f) =>
      f.type !== "file" && !hiddenFromStaff(f, schema) && isVisible(f, app.formData ?? {}));
    if (answers.length === 0) continue;
    // A part called "Documents" that also asks something else is named after that, e.g. "Group members".
    const label = /^documents?$/i.test(step.title.trim())
      ? (answers.length === 1 ? staffLabel(answers[0]) : "More details")
      : staffTitle(step);
    pages.push({ id: `form-${step.id}`, label, stepId: step.id });
  }
  pages.push({ id: "documents", label: "Documents" });
  pages.push({ id: "decision", label: app.canAct ? "Decision" : "Status" });
  return pages;
}

// ---------- Pages ----------

// Administrators: give the case to a case officer, or move it to another one (D6, changed 2 Dec).
function AssignPage({ app, onAssigned }) {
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
      <h2>{current ? "Reassign this case" : "Assign this case"}</h2>
      {current
        ? <p><strong>{current.name}</strong> is working on this case. Choose someone else to move it to them.</p>
        : <p>No case officer yet. Everyone can read it, but only the case officer you choose can act on it.</p>}

      {officers && choices.length === 0 ? (
        <p className="field-hint">
          {officers.length === 0 ? "There are no active case officers. Add one under Staff accounts." : "There are no other active case officers."}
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
            <option value="">{officers ? "Choose a case officer…" : "Loading case officers…"}</option>
            {choices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <button type="submit" className="btn" disabled={saving || !officers}>
            {saving ? "Saving…" : current ? "Reassign" : "Assign"}
          </button>
        </div>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  );
}

function ApplicantPage({ app }) {
  return (
    <div className="panel">
      <h2>Applicant &amp; case</h2>
      <dl className="facts facts--plain">
        <div><dt>Name</dt><dd>{app.applicant.name}</dd></div>
        <div><dt>Email</dt><dd>{app.applicant.email}</dd></div>
        <div><dt>Phone</dt><dd>{app.applicant.phone ?? "—"}</dd></div>
        <div><dt>Service</dt><dd>{app.service.name}</dd></div>
        <div><dt>Submitted</dt><dd>{formatDateTime(app.submittedAt ?? app.createdAt)}</dd></div>
        <div><dt>Fee</dt><dd>{Number(app.feeAmount) > 0 ? kwacha(app.feeAmount) : "No fee"}</dd></div>
      </dl>
    </div>
  );
}

// One document, fetched with the login token and shown on the page: pictures as pictures, PDFs in a viewer.
function DocumentViewer({ doc, question }) {
  const [state, setState] = useState({ url: null, error: "" });

  useEffect(() => {
    let url;
    let current = true;
    getDocumentFile(doc.id)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        if (current) setState({ url, error: "" });
      })
      .catch((err) => current && setState({
        url: null,
        error: err.status === 403 ? "Only the assigned case officer and administrators can open this file." : err.message,
      }));
    return () => { current = false; if (url) URL.revokeObjectURL(url); };
  }, [doc.id]);

  const isImage = doc.mimeType?.startsWith("image/");
  const isPdf = doc.mimeType === "application/pdf";
  const sizeKb = doc.sizeBytes ? `${Math.max(1, Math.round(doc.sizeBytes / 1024))} KB` : "";

  return (
    <figure className="doc">
      <figcaption className="doc__head">
        {question && <span className="doc__question">{question}</span>}
        <strong>{doc.originalName ?? `Document ${doc.id}`}</strong>
        <span className="field-hint">{sizeKb}</span>
        {state.url && <a href={state.url} download={doc.originalName ?? `document-${doc.id}`} className="link-btn">Download</a>}
      </figcaption>
      {state.error && <p className="field-error">{state.error}</p>}
      {!state.url && !state.error && <p className="status">Loading…</p>}
      {state.url && isImage && <img className="doc__image" src={state.url} alt={doc.originalName ?? "Uploaded picture"} />}
      {state.url && isPdf && <iframe className="doc__pdf" src={state.url} title={doc.originalName ?? "PDF document"} />}
      {state.url && !isImage && !isPdf && <p className="muted">This file type can’t be shown here. Use Download.</p>}
    </figure>
  );
}

function DocumentsPage({ app }) {
  // fieldName -> the question the applicant answered with this file, e.g. "Copy of NRC"
  const fileQuestions = Object.fromEntries(
    (app.service.formSchema?.steps ?? []).flatMap((s) => s.fields).filter((f) => f.type === "file").map((f) => [f.name, staffLabel(f)])
  );
  if (app.documents.length === 0) {
    return (
      <div className="panel">
        <h2>Documents</h2>
        <p className="muted">No documents are attached to this application.</p>
      </div>
    );
  }
  return (
    <div className="panel">
      <h2>Documents ({app.documents.length})</h2>
      <div className="docs">
        {app.documents.map((doc) => <DocumentViewer key={doc.id} doc={doc} question={fileQuestions[doc.fieldName] ?? doc.fieldName} />)}
      </div>
    </div>
  );
}

function DecisionForm({ app, onDecided }) {
  const approve = approveWording(app);
  const paid = app.status === "PAYMENT_PAID";
  // A paid application can't be returned, only approved or rejected (and the payment refunded).
  const actions = [
    { id: "APPROVE", label: approve.label, hint: approve.hint },
    ...(paid ? [] : [{ id: "RETURN", label: "Return to the applicant", hint: "Sends it back so they can fix something. Say exactly what they need to change." }]),
    { id: "REJECT", label: "Reject", hint: paid ? "Final. The applicant’s payment is refunded. Give the reason they will see." : "Final. Give the reason the applicant will see." },
  ];
  const [action, setAction] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const needsComment = action === "REJECT" || action === "RETURN";
  const chosen = actions.find((a) => a.id === action);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!action) return setError("Choose what to do with this application.");
    if (needsComment && !comment.trim()) return setError("Add a comment so the applicant knows why.");
    setSaving(true);
    setError("");
    try {
      onDecided(await decideApplication(app.id, action, comment.trim()), action);
    } catch (err) {
      setError(err.message);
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
          {actions.map((a) => (
            <label key={a.id} className={`choice choice--${a.id.toLowerCase()} ${action === a.id ? "is-on" : ""}`}>
              <input type="radio" name="action" value={a.id} checked={action === a.id} onChange={() => { setAction(a.id); setError(""); }} />
              {a.label}
            </label>
          ))}
        </div>
        {chosen && <p className="field-hint">{chosen.hint}</p>}
      </fieldset>
      <div className="field">
        <label htmlFor="comment">Comment {needsComment ? "" : <span className="optional">(optional)</span>}</label>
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

// "Verify payment": the case officer confirms the money arrived before approving for issuance (D12).
function VerifyPayment({ app, user, onVerified }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toVerify = app.payments.find((p) => p.status === "PAID" && !p.verifiedAt);
  const mayVerify = user.role === "ADMIN" || app.assignedOfficer?.id === user.id;
  if (!toVerify || !mayVerify) return null;

  async function handleVerify() {
    setSaving(true);
    setError("");
    try {
      await verifyPayment(toVerify.id);
      await onVerified();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="verify-pay">
      <p>Receipt <strong>{toVerify.receiptNo}</strong>: check the money arrived, then verify it. Approving for issuance needs this first.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button type="button" className="btn" onClick={handleVerify} disabled={saving}>
        {saving ? "Verifying…" : `Verify payment of ${kwacha(toVerify.amount)}`}
      </button>
    </div>
  );
}

function DecisionPage({ app, user, onDecided, onVerified }) {
  const total = app.payments.reduce((sum, p) => sum + Number(p.amount), 0);
  return (
    <div className="decision-grid">
      <div>
        {app.canAct ? (
          <DecisionForm key={`${app.status}-${app.currentStep}`} app={app} onDecided={onDecided} />
        ) : (
          <div className="panel">
            <h2>Status: {STATUS_LABELS[app.status] ?? app.status}</h2>
            <p className="muted">
              {!OPEN_STATUSES.includes(app.status)
                ? "No review decision is waiting on this case."
                : user.role !== "ADMIN" && !app.assignedOfficer
                  ? "This case isn’t assigned yet. An administrator will assign it to a case officer. You can read it, but not act on it."
                  : user.role !== "ADMIN" && app.assignedOfficer?.id !== user.id
                    ? `This case is assigned to ${app.assignedOfficer.name}. You can read it, but only they can act on it.`
                    : `This is waiting for ${app.step?.roleRequired === "ADMIN" ? "an administrator" : "the case officer"} at “${app.step?.name}”.`}
            </p>
          </div>
        )}
        <div className="panel">
          <h2>Fees</h2>
          {Number(app.feeAmount) > 0 ? <p>Fee for this application: <strong>{kwacha(app.feeAmount)}</strong></p> : <p className="muted">No fee for this application.</p>}
          {app.payments.length > 0 && (
            <ul className="plain-list">
              {app.payments.map((p) => (
                <li key={p.id}>
                  <strong>{kwacha(p.amount)}</strong> <span className={`pay pay--${p.status.toLowerCase()}`}>{p.status.toLowerCase()}</span>
                  {p.verifiedAt && <span className="field-hint"> · verified</span>}
                </li>
              ))}
              {app.payments.length > 1 && <li>Total: {kwacha(total)}</li>}
            </ul>
          )}
          <VerifyPayment app={app} user={user} onVerified={onVerified} />
        </div>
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
    </div>
  );
}

// ---------- The case page ----------

export default function ApplicationReview() {
  const { referenceNo } = useParams();
  const { user } = useAuth();
  const isAdmin = user.role === "ADMIN";
  const [params, setParams] = useSearchParams();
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
        <div className="notice notice--error" role="alert"><strong>This application couldn’t load.</strong> {error.message}</div>
      </section>
    );
  }

  const pages = pagesFor(app, isAdmin);
  const index = Math.max(0, pages.findIndex((p) => p.id === params.get("page")));
  const page = pages[index];
  const progress = pages.length > 1 ? (index / (pages.length - 1)) * 100 : 100;

  function goTo(i) {
    setParams({ page: pages[i].id }, { replace: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleAssigned(updated) {
    setResult({ ref: referenceNo, app: updated, error: null });
    setFlash(`Assigned to ${updated.assignedOfficer?.name}. It’s now in their My cases.`);
  }

  async function handleVerified() {
    const fresh = await getApplication(referenceNo);
    setResult({ ref: referenceNo, app: fresh, error: null });
    setFlash("Payment verified. You can now approve it for issuance.");
  }

  function handleDecided(updated, action) {
    setResult({ ref: referenceNo, app: updated, error: null });
    setFlash(action === "APPROVE" && updated.status === "UNDER_REVIEW"
      ? `Approved. It’s now with ${updated.step?.roleRequired === "ADMIN" ? "the administrator" : "the next officer"} for “${updated.step?.name}”.`
      : `Saved. The application is now: ${STATUS_LABELS[updated.status] ?? updated.status}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <section className="staff-page case">
      <p><Link to="/staff/cases">← Cases</Link></p>

      <header className="review-head">
        <div>
          <p className="dform__step">{app.service.name}</p>
          <h1>{app.referenceNo}</h1>
          <p className="field-hint">
            {app.assignedOfficer ? <>Case officer: <strong>{app.assignedOfficer.name}</strong></> : <span className="unassigned-tag">Unassigned</span>}
            {app.step && OPEN_STATUSES.includes(app.status) && <> · Stage {app.step.order} of {app.step.total}: {app.step.name}</>}
          </p>
        </div>
        <StatusBadge status={app.status} />
      </header>

      <ol className="stepper stepper--compact" aria-label="Approval steps">
        <li className="stepper__item is-done">
          <span className="stepper__dot" aria-hidden="true" />
          <span>Submitted<br /><small>{formatDateTime(app.submittedAt ?? app.createdAt)}</small></span>
        </li>
        {app.workflowSteps.map((step) => {
          const state = stepState(step, app);
          return (
            <li key={step.id} className={`stepper__item is-${state}`} aria-current={state === "current" ? "step" : undefined}>
              <span className="stepper__dot" aria-hidden="true" />
              <span>{step.name}<br /><small>{step.roleRequired === "ADMIN" ? "Administrator" : "Case officer"}</small></span>
            </li>
          );
        })}
      </ol>

      {flash && <div className="notice notice--success" role="status">{flash}</div>}

      {/* Which page of the case you're on. The bar slides along as you move through the pages. */}
      <nav className="case-pages" aria-label="Case pages">
        <div className="case-pages__track" aria-hidden="true">
          <div className="case-pages__bar" style={{ width: `${progress}%` }} />
        </div>
        <ol className="case-pages__list">
          {pages.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                className={`case-pages__item ${i === index ? "is-current" : i < index ? "is-done" : ""}`}
                aria-current={i === index ? "page" : undefined}
                onClick={() => goTo(i)}
              >
                <span className="case-pages__num">{i < index ? "✓" : i + 1}</span>
                <span className="case-pages__label">{p.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="case-pages__where">Page {index + 1} of {pages.length}: <strong>{page.label}</strong></p>
      </nav>

      <div className="case-page" key={page.id}>
        {page.id === "assign" && <AssignPage app={app} onAssigned={handleAssigned} />}
        {page.id === "applicant" && <ApplicantPage app={app} />}
        {page.stepId && (
          <div className="panel">
            <h2>{page.label}</h2>
            <AnswerList schema={app.service.formSchema} formData={app.formData} stepId={page.stepId} hideFiles />
          </div>
        )}
        {page.id === "documents" && <DocumentsPage app={app} />}
        {page.id === "decision" && <DecisionPage app={app} user={user} onDecided={handleDecided} onVerified={handleVerified} />}
      </div>

      <div className="case-nav">
        {index > 0
          ? <button type="button" className="btn btn--ghost" onClick={() => goTo(index - 1)}>← {pages[index - 1].label}</button>
          : <span />}
        {index < pages.length - 1 && (
          <button type="button" className="btn" onClick={() => goTo(index + 1)}>Next: {pages[index + 1].label} →</button>
        )}
      </div>
    </section>
  );
}
