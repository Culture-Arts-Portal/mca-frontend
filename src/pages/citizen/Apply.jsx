import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getServiceBySlug } from "../../api/services";
import { submitApplication } from "../../api/applications";
import { uploadDocuments, deleteDocument } from "../../api/documents";
import DynamicForm from "../../components/form/DynamicForm";
import { useAuth } from "../../context/AuthContext";

function fileFieldNames(schema) {
  return new Set(schema.steps.flatMap((s) => s.fields).filter((f) => f.type === "file").map((f) => f.name));
}

export default function Apply() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [service, setService] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    getServiceBySlug(slug).then(setService).catch(setError);
  }, [slug]);

  if (error?.status === 404) {
    return (
      <section className="narrow">
        <h1>Service not found</h1>
        <p className="lead">There’s no service to apply for at this address.</p>
        <Link to="/services" className="btn">See all services</Link>
      </section>
    );
  }

  if (error) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>This form couldn’t load.</strong> {error.message}
      </div>
    );
  }

  if (!service) return <p className="status">Loading form…</p>;

  if (!service.formSchema?.steps) {
    return (
      <section className="narrow">
        <h1>{service.name}</h1>
        <p className="lead">The online form for this service isn’t ready yet.</p>
      </section>
    );
  }

  // Submitted: show the reference number and what happens next.
  if (result) {
    const fee = Number(result.fee);
    const nextSteps = [...(service.workflowSteps ?? [])].sort((a, b) => a.stepOrder - b.stepOrder);
    return (
      <section className="success narrow">
        <div className="success__icon" aria-hidden="true">✓</div>
        <h1>Application submitted</h1>
        <p className="lead">Keep your reference number. You’ll need it if you contact the ministry.</p>
        <div className="ref-card">
          <span className="ref-card__label">Reference number</span>
          <span className="ref-card__value">{result.referenceNo}</span>
        </div>
        {fee > 0 && <p>Fee: <strong>K{fee.toFixed(2)}</strong>. You’ll be asked to pay once an officer approves it.</p>}
        {nextSteps.length > 0 && (
          <>
            <h2>What happens next</h2>
            <ol className="detail-list">
              {nextSteps.map((step) => <li key={step.id}>{step.name}</li>)}
            </ol>
          </>
        )}
        <div className="hero__actions">
          <Link to="/my-applications" className="btn">See my applications</Link>
          <Link to="/services" className="btn btn--ghost">Back to services</Link>
        </div>
      </section>
    );
  }

  const schema = service.formSchema;
  const fileFields = fileFieldNames(schema);

  // How file fields upload: DynamicForm passes these down to each file field.
  const fileHandlers = {
    upload: (field, files) => uploadDocuments(service.slug, field.name, files),
    remove: (doc) => deleteDocument(doc.id),
  };

  async function handleSubmit(answers, declaration) {
    // File fields hold the uploaded documents; the server only wants their ids.
    const formData = Object.fromEntries(
      Object.entries(answers).map(([name, value]) => [name, fileFields.has(name) ? value.map((d) => d.id) : value])
    );
    const submitted = await submitApplication(service.slug, formData, declaration);
    setResult(submitted);
    window.scrollTo({ top: 0 });
  }

  return (
    <section>
      <p><Link to={`/services/${slug}`}>← {service.name}</Link></p>
      {schema.requires?.reuseDocuments?.length > 0 && (
        <div className="notice">
          Documents from your approved artist registration, like your NRC and work samples, are
          included automatically. You don’t need to upload them again.
        </div>
      )}
      <DynamicForm key={service.slug} schema={schema} baseFee={service.fee} onSubmit={handleSubmit} fileHandlers={fileHandlers}
        accountName={user?.name ?? ""}
      />
    </section>
  );
}