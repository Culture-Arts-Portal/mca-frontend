import { useRef, useState } from "react";
import FieldInput from "./FieldInput";
import { displayAnswer, initialValues, labelsOf, validateStep, visibleFields, visibleValues } from "./schemaUtils";

// The fee for this application. With feeRules, it depends on one of the answers.
// Returns a number, or null if the amount isn't confirmed yet.
function feeFor(schema, values, baseFee) {
  const rules = schema.feeRules;
  if (!rules) return Number(baseFee) || 0;
  const amount = rules.amounts?.[values[rules.field]];
  return amount == null ? null : Number(amount);
}

// Names match when they're the same ignoring capitals and spaces (the backend's rule, API.md).
const squash = (name) => name.toLowerCase().replace(/\s+/g, "");

// initial: earlier answers to start from (e.g. when fixing a returned application).
// submitLabel: the button text, e.g. "Resubmit application".
export default function DynamicForm({
  schema, baseFee = 0, onSubmit, fileHandlers, accountName = "", initial, submitLabel = "Submit application",
}) {
  const steps = schema.steps ?? [];
  const labels = labelsOf(schema);
  const reviewIndex = steps.length; // the review screen comes after the last schema step

  const [values, setValues] = useState(() => ({ ...initialValues(schema), ...initial }));
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState({});
  const [declared, setDeclared] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [declarationError, setDeclarationError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const summaryRef = useRef(null);

  const onReview = stepIndex === reviewIndex;
  const step = steps[stepIndex];
  const fee = feeFor(schema, values, baseFee);
  const feeText = fee === null ? "To be confirmed by the ministry" : fee > 0 ? `K${fee.toFixed(2)}` : null;

  function goTo(index) {
    setStepIndex(index);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Save the new answer and clear its error (and its rows' errors, for repeaters).
  function handleChange(name, newValue) {
    setValues((prev) => ({ ...prev, [name]: newValue }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (key === name || key.startsWith(`${name}.`)) delete next[key];
      }
      return next;
    });
  }

  // Show the problems, and move keyboard focus to the summary so everyone notices it.
  function showProblems(found) {
    setErrors(found);
    setTimeout(() => summaryRef.current?.focus(), 0);
  }

  function handleContinue() {
    const found = validateStep(step, values, labels);
    if (Object.keys(found).length > 0) return showProblems(found);
    goTo(stepIndex + 1);
  }

  async function handleSubmit() {
    // Check every step again: answers could have changed after going back with Edit.
    for (let i = 0; i < steps.length; i++) {
      const found = validateStep(steps[i], values, labels);
      if (Object.keys(found).length > 0) {
        setStepIndex(i);
        return showProblems(found);
      }
    }
    // The declaration is the applicant's signature (API.md, "Applicant's signature on the GS1").
    let declaration;
    if (schema.declaration) {
      const name = typedName.trim().replace(/\s+/g, " ");
      if (!declared) return setDeclarationError("Tick the box to confirm before submitting.");
      if (!name) return setDeclarationError("Type your full name to sign.");
      if (accountName && squash(name) !== squash(accountName)) {
        return setDeclarationError(`Type your name as it is on your account: ${accountName}.`);
      }
      declaration = { typedName: name, agreed: true };
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit(visibleValues(schema, values), declaration); // hidden answers are left out
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Turn { "members.0.nrc": "..." } into readable lines for the error summary.
  const problemList = Object.entries(errors).map(([key, message]) => {
    const [top, row] = key.split(".");
    const where = row !== undefined ? `${labels[top]}, row ${Number(row) + 1}` : labels[top];
    return message.includes(where) ? message : `${where}: ${message}`;
  });

  const title = onReview ? "Review and submit" : step.title;

  return (
    <div className="dform">
      <p className="dform__step">Step {stepIndex + 1} of {steps.length + 1}</p>
      <h2 className="dform__title">{title}</h2>
      <div className="segments" aria-hidden="true">
        {Array.from({ length: steps.length + 1 }, (_, i) => (
          <span key={i} className={i < stepIndex ? "seg done" : i === stepIndex ? "seg cur" : "seg"} />
        ))}
      </div>

      {problemList.length > 0 && (
        <div className="notice notice--error" role="alert" tabIndex={-1} ref={summaryRef}>
          <strong>
            {problemList.length === 1 ? "There’s a problem on this step" : `There are ${problemList.length} problems on this step`}
          </strong>
          <ul>
            {problemList.map((text) => <li key={text}>{text}</li>)}
          </ul>
        </div>
      )}

      {!onReview && (
        <div className="form">
          {step.intro && <div className="notice">{step.intro}</div>}
          {visibleFields(step, values).map((field) => (
            <FieldInput
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(v) => handleChange(field.name, v)}
              errors={errors}
              fileHandlers={fileHandlers}
            />
          ))}
        </div>
      )}

      {onReview && (
        <div className="review">
          {steps.map((s, i) => (
            <section className="review-card" key={s.id}>
              <div className="review-card__head">
                <h3>{s.title}</h3>
                <button type="button" className="link-btn" onClick={() => goTo(i)}>Edit</button>
              </div>
              <dl>
                {visibleFields(s, values).map((f) => (
                  <div className="review-row" key={f.name}>
                    <dt>{f.label}</dt>
                    <dd>{displayAnswer(f, values[f.name])}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}

          {feeText && (
            <div className="review-fee">
              <span>Fee</span>
              <strong>{feeText}</strong>
            </div>
          )}
          {feeText && (
            <p className="field-hint">You’ll be asked to pay once an officer approves your application.</p>
          )}

          {schema.declaration && (
            <div className="field">
              <label className="check">
                <input
                  type="checkbox"
                  checked={declared}
                  onChange={(e) => {
                    setDeclared(e.target.checked);
                    setDeclarationError("");
                  }}
                />
                <span>{schema.declaration}</span>
              </label>
              <label className="field-label" htmlFor="declaration-name">Type your full name to sign</label>
              <input
                className="input"
                id="declaration-name"
                autoComplete="name"
                value={typedName}
                placeholder={accountName || undefined}
                onChange={(e) => {
                  setTypedName(e.target.value);
                  setDeclarationError("");
                }}
                aria-invalid={Boolean(declarationError)}
                aria-describedby={declarationError ? "declaration-error" : undefined}
              />
              {declarationError && <p className="field-error" id="declaration-error">{declarationError}</p>}
            </div>
          )}

          {submitError && (
            <div className="notice notice--error" role="alert">
              <strong>We couldn’t submit your application.</strong> {submitError}
            </div>
          )}
        </div>
      )}

      <div className="dform__actions">
        {stepIndex > 0 && (
          <button type="button" className="btn btn--ghost" onClick={() => goTo(stepIndex - 1)}>Back</button>
        )}
        {onReview ? (
          <button type="button" className="btn" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting…" : submitLabel}
          </button>
        ) : (
          <button type="button" className="btn" onClick={handleContinue}>Continue</button>
        )}
      </div>
    </div>
  );
}