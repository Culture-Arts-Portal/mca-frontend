import { allFields, hasOptions } from "./builderUtils";

// The fee: either one fixed amount (services.fee) or an amount per answer (formSchema.feeRules),
// like the event permit, which charges by expected attendance. All amounts are in kwacha.
export default function FeeEditor({ fee, schema, onFeeChange, onSchemaChange }) {
  const rules = schema.feeRules;
  const sources = allFields(schema).filter((f) => hasOptions(f.type));
  const source = sources.find((f) => f.name === rules?.field);

  function toggleRules(on) {
    if (!on) {
      const rest = { ...schema };
      delete rest.feeRules;
      return onSchemaChange(rest);
    }
    const first = sources[0];
    onSchemaChange({
      ...schema,
      feeRules: { field: first.name, currency: "ZMW", unit: "kwacha", amounts: Object.fromEntries(first.options.map((o) => [o.value, null])) },
    });
  }

  function setSource(name) {
    const field = sources.find((f) => f.name === name);
    onSchemaChange({ ...schema, feeRules: { ...rules, field: name, amounts: Object.fromEntries(field.options.map((o) => [o.value, null])) } });
  }

  function setAmount(value, text) {
    const amount = text === "" ? null : Number(text); // empty = not decided yet (null)
    onSchemaChange({ ...schema, feeRules: { ...rules, amounts: { ...rules.amounts, [value]: amount } } });
  }

  return (
    <div className="fee-editor">
      <div className="field">
        <label htmlFor="fee">{rules ? "Fallback fee (kwacha)" : "Fee (kwacha)"}</label>
        <input id="fee" className="input input--short" type="number" min="0" step="0.01" value={fee} onChange={(e) => onFeeChange(e.target.value)} />
        <p className="field-hint">0 means the service is free.</p>
      </div>

      <label className="check">
        <input type="checkbox" checked={Boolean(rules)} disabled={!rules && sources.length === 0} onChange={(e) => toggleRules(e.target.checked)} />
        <span>
          The fee depends on an answer
          {sources.length === 0 && <span className="field-hint"> (add a Dropdown or Buttons question first)</span>}
        </span>
      </label>

      {rules && (
        <div className="sub-editor">
          <div className="field">
            <label htmlFor="fee-source">Depends on</label>
            <select id="fee-source" className="input" value={rules.field} onChange={(e) => setSource(e.target.value)}>
              {sources.map((f) => <option key={f.name} value={f.name}>{f.label}</option>)}
            </select>
          </div>
          {source?.options.map((o) => (
            <div key={o.value} className="option-row">
              <label htmlFor={`amt-${o.value}`} className="option-row__label">{o.label}</label>
              <input
                id={`amt-${o.value}`}
                className="input input--short"
                type="number"
                min="0"
                step="0.01"
                value={rules.amounts[o.value] ?? ""}
                placeholder="Not set"
                aria-invalid={rules.amounts[o.value] == null}
                onChange={(e) => setAmount(o.value, e.target.value)}
              />
            </div>
          ))}
          <p className="field-hint">Every answer needs an amount before the service can be published. An empty amount is never treated as K0.</p>
        </div>
      )}
    </div>
  );
}
