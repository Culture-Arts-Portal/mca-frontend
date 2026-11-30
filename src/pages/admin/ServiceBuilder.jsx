import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createService, getServiceForEditing, updateService } from "../../api/backOffice";
import DynamicForm from "../../components/form/DynamicForm";
import FeeEditor from "../../components/backoffice/builder/FeeEditor";
import FormEditor from "../../components/backoffice/builder/FormEditor";
import PreviewBoundary from "../../components/backoffice/builder/PreviewBoundary";
import WorkflowEditor from "../../components/backoffice/builder/WorkflowEditor";
import { emptyService, fromServer, slugify, toServer } from "../../components/backoffice/builder/builderUtils";

const TABS = [
  { id: "details", label: "Details & fee" },
  { id: "form", label: "Form" },
  { id: "workflow", label: "Approval steps" },
  { id: "preview", label: "Preview" },
  { id: "json", label: "JSON" },
];

// The service builder: one page to create or edit a service.
// /admin/services/new        -> creates (POST /services)
// /admin/services/:id/edit   -> edits   (PUT /services/:id)
export default function ServiceBuilder() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();

  const [draft, setDraft] = useState(() => (isNew ? emptyService() : null));
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("details");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState("");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState("");

  useEffect(() => {
    if (isNew) return;
    getServiceForEditing(id)
      .then((service) => setDraft(fromServer(service)))
      .catch((err) => setLoadError(err.status === 404 ? "This service doesn’t exist." : err.message));
  }, [id, isNew]);

  if (loadError) {
    return (
      <section>
        <p><Link to="/admin/services">← Services</Link></p>
        <div className="notice notice--error" role="alert"><strong>Couldn’t open the service.</strong> {loadError}</div>
      </section>
    );
  }
  if (!draft) return <p className="status">Loading service…</p>;

  function update(changes) {
    setDraft((prev) => ({ ...prev, ...changes }));
    setSaved("");
    setSaveError(""); // an old error no longer applies once something changes
  }

  function setName(name) {
    // A new service's slug follows its name until the admin edits the slug themselves.
    update(slugTouched ? { name } : { name, slug: slugify(name) });
  }

  function openTab(next) {
    if (next === "json") {
      setJsonText(JSON.stringify(draft.formSchema, null, 2));
      setJsonError("");
    }
    setTab(next);
  }

  function applyJson() {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.steps)) {
        throw new Error("The form must be an object with a steps list.");
      }
      update({ formSchema: parsed });
      setJsonError("");
      setSaved("JSON applied. Remember to save the service.");
    } catch (err) {
      setJsonError(err.message);
    }
  }

  async function handleSave(publish) {
    setSaving(true);
    setSaveError("");
    setSaved("");
    const body = toServer({ ...draft, isPublished: publish });
    try {
      if (isNew) {
        const created = await createService(body);
        navigate(`/admin/services/${created.id}/edit`, { replace: true });
      } else {
        const updated = await updateService(id, body);
        setDraft(fromServer(updated));
        setSaved(publish ? "Saved and published. Citizens can now apply." : "Saved as a draft. Citizens can’t see it.");
      }
    } catch (err) {
      setSaveError(err.message); // the backend names the first problem, e.g. "The fee for "500 to 1,999 people" has no amount..."
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="builder">
      <p><Link to="/admin/services">← Services</Link></p>
      <div className="page-head">
        <div>
          <h1>{isNew ? "New service" : draft.name || "Untitled service"}</h1>
          <p className="lead">
            {draft.isPublished ? "Published: citizens can apply." : "Draft: only staff can see it."}
          </p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Service builder">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? "is-on" : ""}`} onClick={() => openTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="builder__body">
        {tab === "details" && (
          <div className="form">
            <div className="field">
              <label htmlFor="svc-name">Service name</label>
              <input id="svc-name" className="input" value={draft.name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Film Screening Licence" />
            </div>
            <div className="field">
              <label htmlFor="svc-slug">Web address</label>
              <input
                id="svc-slug"
                className="input input--code"
                value={draft.slug}
                onChange={(e) => { setSlugTouched(true); update({ slug: slugify(e.target.value) }); }}
              />
              <p className="field-hint">The service will live at /services/{draft.slug || "…"}</p>
            </div>
            <div className="field">
              <label htmlFor="svc-desc">Short description</label>
              <textarea id="svc-desc" className="input input--area" rows={3} maxLength={500} value={draft.description} onChange={(e) => update({ description: e.target.value })} />
            </div>
            <FeeEditor
              fee={draft.fee}
              schema={draft.formSchema}
              onFeeChange={(fee) => update({ fee })}
              onSchemaChange={(formSchema) => update({ formSchema })}
            />
          </div>
        )}

        {tab === "form" && <FormEditor schema={draft.formSchema} onChange={(formSchema) => update({ formSchema })} />}

        {tab === "workflow" && <WorkflowEditor steps={draft.workflowSteps} onChange={(workflowSteps) => update({ workflowSteps })} />}

        {tab === "preview" && (
          <div>
            <p className="field-hint">This is what citizens will see. Nothing is sent when you submit here.</p>
            <div className="preview-frame">
              <PreviewBoundary key={JSON.stringify(draft.formSchema)}>
                <DynamicForm
                  schema={draft.formSchema}
                  baseFee={draft.fee}
                  onSubmit={async () => setSaved("Preview only: the form works. Nothing was sent.")}
                />
              </PreviewBoundary>
            </div>
          </div>
        )}

        {tab === "json" && (
          <div className="field">
            <label htmlFor="json">formSchema (form_schema v1)</label>
            <p className="field-hint">For everything the visual editor doesn’t cover: validation rules, file types, repeater columns, requires.</p>
            <textarea
              id="json"
              className="input input--area input--code json-editor"
              rows={24}
              spellCheck={false}
              value={jsonText}
              onChange={(e) => { setJsonText(e.target.value); setJsonError(""); }}
              aria-invalid={Boolean(jsonError)}
            />
            {jsonError && <p className="field-error" role="alert">{jsonError}</p>}
            <div><button type="button" className="btn btn--small" onClick={applyJson}>Apply JSON</button></div>
          </div>
        )}
      </div>

      <div className="builder__bar">
        {saveError && <p className="field-error" role="alert">{saveError}</p>}
        {saved && <p className="saved-msg" role="status">{saved}</p>}
        <div className="builder__actions">
          <button type="button" className="btn btn--ghost" disabled={saving} onClick={() => handleSave(false)}>
            {draft.isPublished ? "Unpublish and save" : "Save draft"}
          </button>
          <button type="button" className="btn" disabled={saving} onClick={() => handleSave(true)}>
            {saving ? "Saving…" : draft.isPublished ? "Save" : "Save and publish"}
          </button>
        </div>
      </div>
    </section>
  );
}
