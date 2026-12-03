import { Link } from "react-router-dom";
import ServiceIcon from "./ServiceIcon";

// One service as a card: icon, name, description, fee. The whole card opens the service.
function feeText(service) {
  const fee = Number(service.fee);
  return fee > 0 ? `K${fee.toFixed(2)}` : "No fee";
}

export default function ServiceCard({ service }) {
  return (
    <li className="svc-card">
      <span className="svc-card__icon"><ServiceIcon slug={service.slug} /></span>
      <h3 className="svc-card__name">
        <Link to={`/services/${service.slug}`} className="svc-card__link">{service.name}</Link>
      </h3>
      <p className="svc-card__desc">{service.description}</p>
      <p className="svc-card__foot">
        <span className="svc-card__fee">{feeText(service)}</span>
        <span className="svc-card__go" aria-hidden="true">View details</span>
      </p>
    </li>
  );
}
