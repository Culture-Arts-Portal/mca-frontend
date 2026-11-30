// Small helpers for the service builder. No React here.

export const FIELD_TYPES = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "time", label: "Time" },
  { value: "email", label: "Email" },
  { value: "tel", label: "Phone" },
  { value: "url", label: "Web link" },
  { value: "select", label: "Dropdown" },
  { value: "choice", label: "Buttons (pick one)" },
  { value: "checkbox", label: "Tick box" },
  { value: "file", label: "File upload" },
  { value: "repeater", label: "List of rows" },
];

export const hasOptions = (type) => type === "select" || type === "choice";

// "Venue name" -> "venueName" (field names are camelCase, see form-schemas/README.md)
export function toCamel(text) {
  const words = String(text).replace(/[^a-zA-Z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
  const name = words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join("");
  return /^[a-z]/.test(name) ? name : `field${name}`;
}

// "Film Screening Licence" -> "film-screening-licence"
export function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

// Every field name in the form, used to keep new names unique and to fill the showIf list.
export function allFields(schema) {
  return (schema.steps ?? []).flatMap((step) => step.fields);
}

export function uniqueName(base, taken) {
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}${n}`)) n += 1;
  return `${base}${n}`;
}

// Move an item up (-1) or down (+1) in a list, returning a new list.
export function move(list, index, direction) {
  const to = index + direction;
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[to]] = [copy[to], copy[index]];
  return copy;
}

// A new field of a given type, with what that type needs to be valid.
export function newField(taken) {
  return { name: uniqueName("newField", taken), type: "text", label: "New question", required: true };
}

export function newStep(index) {
  return { id: `step${index + 1}`, title: `Step ${index + 1}`, fields: [] };
}

export function emptyService() {
  return {
    name: "",
    slug: "",
    description: "",
    fee: "0",
    isPublished: false,
    workflowSteps: [{ name: "Officer Review", roleRequired: "OFFICER" }],
    formSchema: {
      version: 1,
      steps: [{ id: "details", title: "Details", fields: [{ name: "fullName", type: "text", label: "Full name", required: true }] }],
      declaration: "I confirm that the information I have given is true and complete.",
    },
  };
}

// Turn what the backend sends (GET /admin/services/:id) into the builder's shape.
export function fromServer(service) {
  return {
    name: service.name,
    slug: service.slug,
    description: service.description ?? "",
    fee: String(service.fee ?? "0"),
    isPublished: service.isPublished,
    workflowSteps: service.workflowSteps.map(({ name, roleRequired }) => ({ name, roleRequired })),
    formSchema: service.formSchema,
  };
}

// And back: the body for POST /services and PUT /services/:id.
export function toServer(draft) {
  return { ...draft, fee: Number(draft.fee || 0), name: draft.name.trim(), slug: draft.slug.trim() };
}
