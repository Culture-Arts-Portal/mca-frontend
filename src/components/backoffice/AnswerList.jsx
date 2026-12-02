import { isVisible } from "../form/schemaUtils";
import { hiddenFromStaff, staffLabel } from "./labels";

// Shows a citizen's answers (applications.form_data) the way an officer wants to read them:
// grouped by the form's steps, with labels instead of field names and option labels instead of values.
// It reads the same form_schema as Person 4's DynamicForm, so no service needs its own page.

function optionLabel(field, value) {
  return field.options?.find((o) => o.value === value)?.label ?? value;
}

function Answer({ field, value }) {
  if (value === undefined || value === null || value === "") return <span className="muted">Not answered</span>;

  switch (field.type) {
    case "checkbox":
      return value ? "Yes" : "No";
    case "select":
    case "choice":
      return optionLabel(field, value);
    case "file": {
      const count = Array.isArray(value) ? value.length : 0;
      return count === 0 ? <span className="muted">No files</span> : `${count} file${count > 1 ? "s" : ""} attached`;
    }
    case "repeater":
      if (!Array.isArray(value) || value.length === 0) return <span className="muted">None added</span>;
      return (
        <table className="mini-table">
          <thead>
            <tr>{field.fields.map((sub) => <th key={sub.name} scope="col">{staffLabel(sub)}</th>)}</tr>
          </thead>
          <tbody>
            {value.map((row, i) => (
              <tr key={i}>
                {field.fields.map((sub) => (
                  <td key={sub.name}><Answer field={sub} value={row?.[sub.name]} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    default:
      return String(value);
  }
}

// stepId: show only that part of the form (the case page shows one part per page).
// hideFiles: leave out file questions (the case page shows the files themselves on its Documents page).
export default function AnswerList({ schema, formData, stepId, hideFiles = false }) {
  const answers = formData ?? {};
  const allSteps = schema?.steps ?? [];
  const steps = stepId ? allSteps.filter((s) => s.id === stepId) : allSteps;
  const known = new Set(allSteps.flatMap((s) => s.fields.map((f) => f.name)));
  // Answers the current form doesn't know about (e.g. the form changed after this application).
  // Shown only when the whole form is shown, not on a single-part page.
  const extra = stepId ? [] : Object.keys(answers).filter((name) => !known.has(name));

  return (
    <div className="answers">
      {steps.map((step) => {
        const fields = step.fields.filter((field) =>
          isVisible(field, answers) && !(hideFiles && (field.type === "file" || hiddenFromStaff(field, schema))));
        if (fields.length === 0) return null;
        return (
          <section key={step.id} className="answers__step">
            {!stepId && <h3>{step.title}</h3>}
            <dl>
              {fields.map((field) => (
                <div key={field.name} className="answers__row">
                  <dt>{staffLabel(field)}</dt>
                  <dd><Answer field={field} value={answers[field.name]} /></dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}

      {extra.length > 0 && (
        <section className="answers__step">
          <h3>Other answers</h3>
          <p className="field-hint">These fields aren’t in the current version of the form.</p>
          <dl>
            {extra.map((name) => (
              <div key={name} className="answers__row">
                <dt><code>{name}</code></dt>
                <dd>{typeof answers[name] === "object" ? JSON.stringify(answers[name]) : String(answers[name])}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
