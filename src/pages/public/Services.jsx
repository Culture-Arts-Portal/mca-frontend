import { useEffect, useState } from "react";
import { getServices } from "../../api/services";
import ServiceCard from "../../components/ServiceCard";

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Runs once when the page opens: browser -> API -> database -> browser.
  useEffect(() => {
    getServices()
      .then(setServices)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <h1>Services</h1>
      <p className="lead">Choose a service to see what you need, what it costs and how to apply.</p>

      {loading && <p className="status">Loading services…</p>}

      {error && (
        <div className="notice notice--error" role="alert">
          <strong>Services couldn’t load.</strong> {error}
        </div>
      )}

      {!loading && !error && services.length === 0 && (
        <p className="status">No services are published yet. Check back soon.</p>
      )}

      {services.length > 0 && (
        <ul className="svc-grid svc-grid--page">
          {services.map((service) => <ServiceCard key={service.id} service={service} />)}
        </ul>
      )}
    </section>
  );
}
