// Shared wording for application statuses and dates on the citizen pages.
// Statuses follow D8 in mca-infra-docs/docs/decisions/2026-11-27-db-design.md.

const STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  REVERTED: "Returned to you",
  APPROVED_FOR_PAYMENT: "Approved for payment",
  PENDING_PAYMENT: "Payment due",
  PAYMENT_PAID: "Paid",
  APPROVED_FOR_ISSUANCE: "Approved",
  PERMIT_ISSUED: "Issued",
  REJECTED: "Rejected",
  // Old names, until migration 1 has run everywhere
  RETURNED: "Returned to you",
  APPROVED: "Approved",
  ISSUED: "Issued",
};

// What a status means for the citizen, used for the badge colour.
const TONES = {
  action: ["REVERTED", "RETURNED", "APPROVED_FOR_PAYMENT", "PENDING_PAYMENT"],
  good: ["PAYMENT_PAID", "APPROVED_FOR_ISSUANCE", "PERMIT_ISSUED", "APPROVED", "ISSUED"],
  bad: ["REJECTED"],
};

// Statuses where every review step is finished.
export const REVIEW_FINISHED = [
  "APPROVED_FOR_PAYMENT", "PENDING_PAYMENT", "PAYMENT_PAID",
  "APPROVED_FOR_ISSUANCE", "PERMIT_ISSUED", "APPROVED", "ISSUED",
];

export function statusLabel(status) {
  return STATUS_LABELS[status] ?? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
}

export function statusTone(status) {
  return Object.keys(TONES).find((tone) => TONES[tone].includes(status)) ?? "progress";
}

// Dates are stored in UTC and shown in Lusaka time (D17).
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lusaka",
  });
}