import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllServices } from "../../api/backOffice";
import { formatDate, kwacha } from "../../components/backoffice/labels";

// Every service, published or not. From here admins open the service builder.
export default function ServiceList() {
  const [services, setServices] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAllServices().then(setServices).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Services</h1>
          <p className="lead">Each service is data: its form, fee and approval steps. Adding one needs no new code.</p>
        </div>
        <Link to="/admin/services/new" className="btn">New service</Link>
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          <strong>Services couldn’t load.</strong> {error}
        </div>
      )}
      {!services && !error && <p className="status">Loading services…</p>}

      {services && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Status</th>
                <th scope="col" className="num">Base fee</th>
                <th scope="col" className="num">Approval steps</th>
                <th scope="col" className="num">Applications</th>
                <th scope="col">Last changed</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <br /><code className="field-hint">{s.slug}</code>
                  </td>
                  <td>
                    <span className={`badge ${s.isPublished ? "badge--approved" : "badge--draft"}`}>
                      {s.isPublished ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="num">{Number(s.fee) > 0 ? kwacha(s.fee) : "Free"}</td>
                  <td className="num">{s._count.workflowSteps}</td>
                  <td className="num">{s._count.applications}</td>
                  <td>{formatDate(s.updatedAt)}</td>
                  <td>
                    <Link to={`/admin/services/${s.id}/edit`}>Edit</Link>
                    {s.isPublished && <> · <Link to={`/services/${s.slug}`}>View</Link></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
