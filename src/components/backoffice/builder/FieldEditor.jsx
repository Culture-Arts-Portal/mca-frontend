import { FIELD_TYPES, hasOptions, toCamel, uniqueName } from "./builderUtils";

// Edits ONE field of the form. Any keys it doesn't show (validation, accept, maxSizeMB,
// a repeater's own fields...) are kept as they are: edit those in the JSON tab.
export default function FieldEditor({ field, otherNames, showIfChoices, onChange }) {
  const set = (changes) => onChange({ ...field, ...changes });
  const id = (part) => `f-${field.name}-${part}`;

  function setLabel(label) {
    // While the name is still the automatic one, keep it in step with the label.
    const auto = field.name.startsWith("newField") || field.name === toCamel(field.label);
    set(auto ? { label, name: uniqueName(toCamel(label || "field"), otherNames) } : { label });
  }

  function setType(type) {
    const changes = { type };
    if (hasOptions(type) && !field.options?.length) {
      changes.options = [{ value: "option-1", label: "Option 1" }, { value: "option-2", label: "Option 2" }];
    }
    if (type === "repeater" && !field.fields?.length) {
      changes.fields = [{ name: "item", type: "text", label: "Item", required: true }];
      changes.addLabel = "Add another";
    }
    if (type === "file" && !field.accept) {
      Object.assign(changes, { accept: ["application/pdf", "image/*"], maxSizeMB: 5, maxFiles: 1 });
    }
    set(changes);
  }

  const options = field.options ?? [];
  const setOption = (i, changes) => set({ options: options.map((o, j) => (j === i ? { ...o, ...changes } : o)) });

  const showIfSource = showIfChoices.find((f) => f.name === field.showIf?.field);

  return (
    <div className="field-editor">
      <div className="grid-2">
        <div className="field">
          <label htmlFor={id("label")}>Question</label>
          <input id={id("label")} className="input" value={field.label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor={id("type")}>Answer type</label>
          <select id={id("type")} className="input" value={field.type} onChange={(e) => setType(e.target.value)}>
            {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor={id("name")}>Saved as</label>
          <input
            id={id("name")}
            className="input input--code"
            value={field.name}
            onChange={(e) => set({ name: e.target.value.replace(/[^a-zA-Z0-9]/g, "") })}
          />
          <p className="field-hint">The key in form_data. Don’t change it once people have applied.</p>
        </div>
        <div className="field">
          <label htmlFor={id("hint")}>Hint <span className="optional">(optional)</span></label>
          <input id={id("hint")} className="input" value={field.hint ?? ""} onChange={(e) => set({ hint: e.target.value || undefined })} />
        </div>
      </div>

      <label className="check">
        <input type="checkbox" checked={field.required} onChange={(e) => set({ required: e.target.checked })} />
        <span>Applicants must answer this</span>
      </label>

      {hasOptions(field.type) && (
        <fieldset className="sub-editor">
          <legend className="field-label">Options</legend>
          {options.map((option, i) => (
            <div key={i} className="option-row">
              <input
                className="input"
                aria-label={`Option ${i + 1} label`}
                value={option.label}
                onChange={(e) => setOption(i, { label: e.target.value })}
                placeholder="Shown to the applicant"
              />
              <input
                className="input input--code"
                aria-label={`Option ${i + 1} saved value`}
                value={option.value}
                onChange={(e) => setOption(i, { value: e.target.value.replace(/\s/g, "-").toLowerCase() })}
                placeholder="saved-value"
              />
              <button type="button" className="link-btn" onClick={() => set({ options: options.filter((_, j) => j !== i) })}>
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={() => set({ options: [...options, { value: `option-${options.length + 1}`, label: `Option ${options.length + 1}` }] })}
          >
            Add option
          </button>
        </fieldset>
      )}

      <fieldset className="sub-editor">
        <legend className="field-label">Only show this question when…</legend>
        <div className="grid-2">
          <select
            className="input"
            aria-label="Depends on question"
            value={field.showIf?.field ?? ""}
            onChange={(e) => set({ showIf: e.target.value ? { field: e.target.value, equals: "" } : undefined })}
          >
            <option value="">Always show it</option>
            {showIfChoices.map((f) => <option key={f.name} value={f.name}>{f.label}</option>)}
          </select>
          {field.showIf && (
            showIfSource?.options ? (
              <select
                className="input"
                aria-label="Has this answer"
                value={field.showIf.equals}
                onChange={(e) => set({ showIf: { ...field.showIf, equals: e.target.value } })}
              >
                <option value="">Choose an answer</option>
                {showIfSource.options.map((o) => <option key={o.value} value={o.value}>is “{o.label}”</option>)}
              </select>
            ) : (
              <input
                className="input"
                aria-label="Has this answer"
                value={String(field.showIf.equals)}
                onChange={(e) => set({ showIf: { ...field.showIf, equals: e.target.value } })}
                placeholder="equals…"
              />
            )
          )}
        </div>
      </fieldset>

      {(field.type === "repeater" || field.type === "file" || field.validation) && (
        <p className="field-hint">
          {field.type === "repeater" && "The columns of each row, "}
          {field.type === "file" && "Allowed file types and sizes, "}
          {field.validation && "Validation rules, "}
          are edited in the <strong>JSON</strong> tab.
        </p>
      )}
    </div>
  );
}
