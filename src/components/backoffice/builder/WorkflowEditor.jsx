import { move } from "./builderUtils";

// The approval steps an application goes through after it's submitted (the workflow_steps table).
export default function WorkflowEditor({ steps, onChange }) {
  const setStep = (i, changes) => onChange(steps.map((s, j) => (j === i ? { ...s, ...changes } : s)));

  return (
    <div className="workflow-editor">
      <p className="field-hint">
        Applications go through these in order. An officer can only act on Officer steps; an admin can act on any step.
        You can’t change the steps while applications for this service are still in review.
      </p>
      <ol className="workflow-list">
        {steps.map((step, i) => (
          <li key={i} className="workflow-row">
            <span className="workflow-row__num">{i + 1}</span>
            <input
              className="input"
              aria-label={`Step ${i + 1} name`}
              value={step.name}
              onChange={(e) => setStep(i, { name: e.target.value })}
              placeholder="e.g. Officer Review"
            />
            <select className="input input--short" aria-label={`Step ${i + 1} who acts`} value={step.roleRequired} onChange={(e) => setStep(i, { roleRequired: e.target.value })}>
              <option value="OFFICER">Officer</option>
              <option value="ADMIN">Admin</option>
            </select>
            <div className="row-actions">
              <button type="button" className="link-btn" aria-label="Move step up" disabled={i === 0} onClick={() => onChange(move(steps, i, -1))}>↑</button>
              <button type="button" className="link-btn" aria-label="Move step down" disabled={i === steps.length - 1} onClick={() => onChange(move(steps, i, 1))}>↓</button>
              <button type="button" className="link-btn link-btn--danger" disabled={steps.length === 1} onClick={() => onChange(steps.filter((_, j) => j !== i))}>Remove</button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn--small btn--ghost" onClick={() => onChange([...steps, { name: "", roleRequired: "OFFICER" }])}>
        Add approval step
      </button>
    </div>
  );
}
