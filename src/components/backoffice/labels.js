// Words shown to staff for the codes the backend uses. Change wording here, not in pages.

// The 10 statuses from D8 (mca-infra-docs/docs/decisions/2026-11-27-db-design.md), in staff words.
export const STATUS_LABELS = {
  DRAFT: "Draft",
  SUBMITTED: "New",
  UNDER_REVIEW: "In review",
  REVERTED: "Returned to applicant",
  APPROVED_FOR_PAYMENT: "Approved for payment",
  PENDING_PAYMENT: "Awaiting payment",
  PAYMENT_PAID: "Paid",
  APPROVED_FOR_ISSUANCE: "Approved for issuance",
  PERMIT_ISSUED: "Issued",
  REJECTED: "Rejected",
};

export const HISTORY_LABELS = {
  SUBMITTED: "Submitted by applicant",
  ASSIGNED: "Assigned to a case officer",
  REASSIGNED: "Reassigned",
  UNASSIGNED: "Back to unassigned",
  STEP_APPROVED: "Step approved",
  APPROVED_FOR_PAYMENT: "Approved for payment",
  APPROVED_FOR_ISSUANCE: "Approved for issuance",
  PERMIT_ISSUED: "Permit issued",
  REJECTED: "Rejected",
  REVERTED: "Returned for changes",
};

// Where a case is after every review step is done.
export const PAYMENT_STATUSES = ["APPROVED_FOR_PAYMENT", "PENDING_PAYMENT", "PAYMENT_PAID"];
export const FINISHED_STATUSES = ["APPROVED_FOR_ISSUANCE", "PERMIT_ISSUED", "REJECTED"];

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

// ---------- Staff roles and case views (Week 4 workspace) ----------

export const ROLE_LABELS = { OFFICER: "Case officer", ADMIN: "Administrator" };

// An open case older than this is "overdue" (same rule as the admin statistics).
export const SLA_DAYS = 7;

export function isOverdue(row) {
  return OPEN_STATUSES.includes(row.status) && Date.now() - new Date(row.createdAt).getTime() > SLA_DAYS * 86400000;
}

// Every status a staff member might look at (drafts are the applicant's own business).
export const STAFF_STATUSES = Object.keys(STATUS_LABELS).filter((s) => s !== "DRAFT");

// The case lists in the sidebar. `match` decides which cases belong in each list.
// Every staff member sees every case. "My cases" is what YOU can act on: for a case officer, the
// cases an administrator assigned to them (canAct comes from the backend). adminOnly views are
// hidden from case officers.
export const CASE_VIEWS = [
  { id: "unassigned", label: "Unassigned", adminOnly: true, empty: "Every open case has a case officer.",
    match: (r) => OPEN_STATUSES.includes(r.status) && !r.assignedOfficer },
  { id: "mine", label: "My cases", empty: "Nothing assigned to you is waiting right now.", match: (r) => r.canAct },
  { id: "open", label: "All open cases", empty: "No cases are open.", match: (r) => OPEN_STATUSES.includes(r.status) },
  { id: "returned", label: "Returned to applicant", empty: "No cases are waiting on applicants.", match: (r) => r.status === "REVERTED" },
  { id: "payment", label: "Payment stage", empty: "No cases are at the payment stage.", match: (r) => PAYMENT_STATUSES.includes(r.status) },
  { id: "done", label: "Completed cases", empty: "No cases have been completed yet.", match: (r) => FINISHED_STATUSES.includes(r.status) },
];

export const viewsFor = (role) => CASE_VIEWS.filter((v) => !v.adminOnly || role === "ADMIN");

// ---------- Staff wording for form titles and questions ----------
// Forms speak to the applicant ("About you", "Your art", "Will you sell tickets?"). For an officer
// that reads as if it were about them, so the back office rewords it. The citizen's form is unchanged.
// A form step can set "staffTitle", and a field "staffLabel", to choose their own staff wording.
export function staffWording(text) {
  let t = String(text ?? "").trim();
  if (/^about you$/i.test(t)) return "About the applicant";
  const your = t.match(/^your\s+(.+)$/i);              // "Your role" -> "Role"
  if (your) return your[1].charAt(0).toUpperCase() + your[1].slice(1);
  t = t
    .replace(/\bHave you\b/g, "Has the applicant").replace(/\bhave you\b/g, "has the applicant")
    .replace(/\bDo you\b/g, "Does the applicant").replace(/\bdo you\b/g, "does the applicant")
    .replace(/\bAre you\b/g, "Is the applicant").replace(/\bare you\b/g, "is the applicant")
    .replace(/\bWere you\b/g, "Was the applicant").replace(/\bwere you\b/g, "was the applicant")
    .replace(/\byou(?:'|\u2019)re\b/gi, "the applicant is")
    .replace(/\byou(?:'|\u2019)ve\b/gi, "the applicant has")
    .replace(/\byour\b/gi, "the applicant\u2019s")
    .replace(/\byou\b/gi, "the applicant");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const staffTitle = (step) => step.staffTitle || staffWording(step.title);
export const staffLabel = (field) => field.staffLabel || staffWording(field.label);

// ---------- Questions staff don't need ----------
// Some questions only choose the citizen's upload boxes, e.g. "How will you upload your NRC?"
// (one file -> one box, front and back -> two boxes). Every answer just picks an upload format, so
// once the files are uploaded the answer means nothing to an officer, and the files are on the
// Documents page. The back office hides a question when EVERY one of its answers only reveals file
// uploads. A question like "Are any performers from outside Zambia?" stays: "No" is real information.
// A field can also set "staffHidden": true in form_schema.
export function hiddenFromStaff(field, schema) {
  if (field.staffHidden) return true;
  if (field.type === "file" || !Array.isArray(field.options) || field.options.length === 0) return false;
  const dependents = (schema?.steps ?? []).flatMap((s) => s.fields).filter((f) => f.showIf?.field === field.name);
  if (dependents.length === 0 || !dependents.every((f) => f.type === "file")) return false;
  return field.options.every((o) => dependents.some((f) => f.showIf.equals === o.value));
}
