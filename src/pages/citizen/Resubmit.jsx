import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApplication, resubmitApplication } from "../../api/applications";
import { uploadDocuments, deleteDocument } from "../../api/documents";
import { useAuth } from "../../context/AuthContext";
import DynamicForm from "../../components/form/DynamicForm";

// Fix and resubmit a REVERTED application (Person 3: PUT /applications/:referenceNo/resubmit).
// The form opens with the earlier answers and files. Each file field's list is the FINAL set:
// keep the old files you still want, remove the rest, add new uploads.
export default function Resubmit() {
  const { referenceNo } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getApplication(referenceNo).then(setApp).catch(setError);
  }, [referenceNo]);

  if (error?.status === 404) {
    return (
      <section className="narrow">
        <h1>Application not found</h1>
        <p className="lead">There’s no application of yours with this reference number.</p>
        <Link to="/my-applications" className="btn">See my applications</Link>
      </section>
    );
  }
  if (error) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>This application couldn’t load.</strong> {error.message}
      </div>
    );
  }
  if (!app) return <p className="status">Loading application…</p>;

  if (app.status !== "REVERTED") {
    return (
      <section className="narrow">
        <h1>Nothing to fix</h1>
        <p className="lead">This application isn’t waiting for changes from you.</p>
        <Link to={`/my-applications/${referenceNo}`} className="btn">Back to the application</Link>
      </section>
    );
  }

  const schema = app.service.formSchema;
  const fileFields = new Set(schema.steps.flatMap((s) => s.fields).filter((f) => f.type === "file").map((f) => f.name));
  const uploads = (app.documents ?? []).filter((d) => !d.kind || d.kind === "UPLOAD");
  const oldIds = new Set(uploads.map((d) => d.id));

  // Earlier answers; file fields get the documents themselves so the form can list them.
  const initial = { ...app.formData };
  for (const name of fileFields) initial[name] = uploads.filter((d) => d.fieldName === name);

  const history = [...(app.history ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const officerComment = history.find((h) => h.comment && h.actor?.role !== "CITIZEN")?.comment;

  const fileHandlers = {
    upload: (field, files) => uploadDocuments(app.service.slug, field.name, files),
    // Old files stay on the server with the application; leaving them out of the list is enough.
    // New uploads that are removed again are deleted.
    remove: (doc) => (oldIds.has(doc.id) ? Promise.resolve() : deleteDocument(doc.id)),
  };

  async function handleSubmit(answers, declaration) {
    const formData = Object.fromEntries(
      Object.entries(answers).map(([name, value]) => [name, fileFields.has(name) ? value.map((d) => d.id) : value])
    );
    await resubmitApplication(referenceNo, formData, declaration);
    navigate(`/my-applications/${referenceNo}`, { state: { resubmitted: true } });
  }

  return (
    <section>
      <p><Link to={`/my-applications/${referenceNo}`}>← {app.service.name}, {referenceNo}</Link></p>
      <h1>Fix and resubmit</h1>
      {officerComment && (
        <div className="notice notice--error" role="status">
          <strong>What the ministry asked for:</strong> {officerComment}
        </div>
      )}
      <p className="lead">Your earlier answers and files are filled in. Change what was asked, then resubmit.</p>
      <DynamicForm
        key={referenceNo}
        schema={schema}
        baseFee={app.feeAmount}
        initial={initial}
        onSubmit={handleSubmit}
        fileHandlers={fileHandlers}
        accountName={user?.name ?? ""}
        submitLabel="Resubmit application"
      />
    </section>
  );
}
