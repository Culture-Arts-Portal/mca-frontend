import { STATUS_LABELS } from "./labels";

// A coloured label for an application status. The colour comes from backoffice.css.
export default function StatusBadge({ status }) {
  return <span className={`badge badge--${status.toLowerCase()}`}>{STATUS_LABELS[status] ?? status}</span>;
}
