import { useState } from "react";
import FieldEditor from "./FieldEditor";
import { FIELD_TYPES, allFields, move, newField, newStep } from "./builderUtils";

const typeLabel = (type) => FIELD_TYPES.find((t) => t.value === type)?.label ?? type;

// Edits the form's steps and their fields: formSchema.steps in form_schema v1.
export default function FormEditor({ schema, onChange }) {
  const [openField, setOpenField] = useState(null); // the name of the field being edited
  const steps = schema.steps ?? [];
  const names = allFields(schema).map((f) => f.name);

  const setSteps = (next) => onChange({ ...schema, steps: next });
  const setStep = (i, changes) => setSteps(steps.map((s, j) => (j === i ? { ...s, ...changes } : s)));
  const setFields = (i, fields) => setStep(i, { fields });

  function addField(i) {
    const field = newField(names);
    setFields(i, [...steps[i].fields, field]);
    setOpenField(field.name);
  }

  return (
    <div className="form-editor">
      <div className="field">
        <label htmlFor="schema-version">Form version</label>
        <input
          id="schema-version"
          className="input input--short"
          type="number"
          min="1"
          value={schema.version}
          onChange={(e) => onChange({ ...schema, version: Math.max(1, parseInt(e.target.value, 10) || 1) })}
        />
        <p className="field-hint">Increase it when you change a form that people have already applied with.</p>
      </div>

      {steps.map((step, i) => (
        <section key={i} className="panel step-card">
          <div className="step-card__head">
            <span className="dform__step">Step {i + 1} of {steps.length}</span>
            <div className="row-actions">
              <button type="button" className="link-btn" disabled={i === 0} onClick={() => setSteps(move(steps, i, -1))}>Move up</button>
              <button type="button" className="link-btn" disabled={i === steps.length - 1} onClick={() => setSteps(move(steps, i, 1))}>Move down</button>
              <button type="button" className="link-btn link-btn--danger" disabled={steps.length === 1} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>Delete step</button>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor={`step-${i}-title`}>Step title</label>
              <input id={`step-${i}-title`} className="input" value={step.title} onChange={(e) => setStep(i, { title: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor={`step-${i}-id`}>Step id</label>
              <input
                id={`step-${i}-id`}
                className="input input--code"
                value={step.id}
                onChange={(e) => setStep(i, { id: e.target.value.replace(/[^a-zA-Z0-9-]/g, "") })}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor={`step-${i}-intro`}>Intro <span className="optional">(optional)</span></label>
            <input id={`step-${i}-intro`} className="input" value={step.intro ?? ""} onChange={(e) => setStep(i, { intro: e.target.value || undefined })} />
          </div>

          <ul className="field-list">
            {step.fields.map((field, k) => {
              const open = openField === field.name;
              const others = names.filter((n) => n !== field.name);
              // showIf may only depend on questions that come earlier in the form.
              const earlier = steps.slice(0, i).flatMap((s) => s.fields).concat(step.fields.slice(0, k));
              return (
                <li key={`${field.name}-${k}`} className={`field-item ${open ? "is-open" : ""}`}>
                  <div className="field-item__summary">
                    <button type="button" className="field-item__toggle" aria-expanded={open} onClick={() => setOpenField(open ? null : field.name)}>
                      <strong>{field.label || "Untitled question"}</strong>
                      <span className="field-hint">
                        {typeLabel(field.type)} · {field.required ? "required" : "optional"}
                        {field.showIf && " · conditional"}
                      </span>
                    </button>
                    <div className="row-actions">
                      <button type="button" className="link-btn" aria-label="Move question up" disabled={k === 0} onClick={() => setFields(i, move(step.fields, k, -1))}>↑</button>
                      <button type="button" className="link-btn" aria-label="Move question down" disabled={k === step.fields.length - 1} onClick={() => setFields(i, move(step.fields, k, 1))}>↓</button>
                      <button type="button" className="link-btn link-btn--danger" onClick={() => setFields(i, step.fields.filter((_, j) => j !== k))}>Remove</button>
                    </div>
                  </div>
                  {open && (
                    <FieldEditor
                      field={field}
                      otherNames={others}
                      showIfChoices={earlier}
                      onChange={(updated) => {
                        setFields(i, step.fields.map((f, j) => (j === k ? updated : f)));
                        if (updated.name !== field.name) setOpenField(updated.name);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn btn--small btn--ghost" onClick={() => addField(i)}>Add question</button>
        </section>
      ))}

      <button type="button" className="btn btn--ghost" onClick={() => setSteps([...steps, newStep(steps.length)])}>Add step</button>

      <div className="field">
        <label htmlFor="declaration">Declaration the applicant ticks before submitting</label>
        <textarea
          id="declaration"
          className="input input--area"
          rows={3}
          value={schema.declaration ?? ""}
          onChange={(e) => onChange({ ...schema, declaration: e.target.value || undefined })}
        />
      </div>
    </div>
  );
}
