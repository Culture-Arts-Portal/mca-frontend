// A simple line icon for each service, chosen by its slug. Decorative: screen readers skip it.
const PATHS = {
  // A brush over a palette: registering as an artist
  "artist-registration": (
    <>
      <path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.6-1.3-.6-2.1 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.9 17 3 12 3Z" />
      <circle cx="7.5" cy="10.5" r="1.2" />
      <circle cx="11" cy="7" r="1.2" />
      <circle cx="15.5" cy="8" r="1.2" />
    </>
  ),
  // A ticket: events and performances
  "event-permit": (
    <>
      <path d="M3 8.5V6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 0 0 5V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4.5a2.5 2.5 0 0 0 0-5Z" />
      <path d="M14 5v2M14 11v2M14 17v2" />
    </>
  ),
  // A seedling growing from a coin: grants
  "arts-grant": (
    <>
      <ellipse cx="12" cy="18" rx="7" ry="2.5" />
      <path d="M12 15.5V9" />
      <path d="M12 11c0-3 2-5 5.5-5 0 3-2 5-5.5 5ZM12 9.5C12 7 10.5 5 7 5c0 2.5 1.5 4.5 5 4.5Z" />
    </>
  ),
};

const FALLBACK = (
  <>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M9 8h6M9 12h6M9 16h4" />
  </>
);

export default function ServiceIcon({ slug, size = 28 }) {
  return (
    <svg
      className="service-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[slug] ?? FALLBACK}
    </svg>
  );
}
