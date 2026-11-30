// Words shown to staff for the codes the backend uses. Change wording here, not in pages.

export const STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED: "New",
  UNDER_REVIEW: "In review",
  RETURNED: "Returned to applicant",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ISSUED: "Issued",
};

export const HISTORY_LABELS = {
  SUBMITTED: "Submitted by applicant",
  STEP_APPROVED: "Step approved",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  RETURNED: "Returned for changes",
};

export const OPEN_STATUSES = ["SUBMITTED", "UNDER_REVIEW"];

// Lusaka time (UTC+2), however the browser is set up. The database stores UTC.
const dateTime = new Intl.DateTimeFormat("en-ZM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lusaka" });
const dateOnly = new Intl.DateTimeFormat("en-ZM", { dateStyle: "medium", timeZone: "Africa/Lusaka" });

export const formatDateTime = (iso) => dateTime.format(new Date(iso));
export const formatDate = (iso) => dateOnly.format(new Date(iso));

// "2 days ago", used in the queue so the oldest applications stand out.
export function waitingFor(iso) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

export const kwacha = (amount) => `K${Number(amount).toLocaleString("en-ZM", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
