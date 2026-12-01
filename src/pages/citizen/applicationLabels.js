// Shared wording for application statuses and dates on the citizen pages.

const STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  RETURNED: "Returned to you",
  REVERTED: "Returned to you",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function statusLabel(status) {
  return STATUS_LABELS[status] ?? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}