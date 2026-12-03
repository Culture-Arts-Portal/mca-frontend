import client from "./client";

// Every back office call (officers and admins) lives here, so pages never build URLs themselves.
// client.js already adds the login token and unwraps { success, data, message } into res.data.

// ---------- Officer: applications ----------

// statuses: e.g. ["SUBMITTED", "UNDER_REVIEW"] (empty = the backend's default: open applications)
export async function getQueue({ statuses = [], service = "" } = {}) {
  const params = {};
  if (statuses.length) params.status = statuses.join(",");
  if (service) params.service = service;
  const res = await client.get("/applications/queue", { params });
  return res.data;
}

export async function getApplication(referenceNo) {
  const res = await client.get(`/applications/${encodeURIComponent(referenceNo)}`);
  return res.data;
}

// action: "APPROVE" | "REJECT" | "RETURN". Returns the updated application.
export async function decideApplication(id, action, comment) {
  const res = await client.patch(`/applications/${id}/status`, { action, comment });
  return res.data;
}

// ---------- Admin: dashboard and service builder ----------

export async function getStats() {
  const res = await client.get("/admin/stats");
  return res.data;
}

export async function getAllServices() {
  const res = await client.get("/admin/services");
  return res.data;
}

export async function getServiceForEditing(id) {
  const res = await client.get(`/admin/services/${id}`);
  return res.data;
}

export async function createService(service) {
  const res = await client.post("/services", service);
  return res.data;
}

export async function updateService(id, service) {
  const res = await client.put(`/services/${id}`, service);
  return res.data;
}

// ---------- Admin: staff accounts (case officers and administrators) ----------

export async function getStaff() {
  const res = await client.get("/admin/staff");
  return res.data;
}

// staff = { name, email, phone?, role: "OFFICER" | "ADMIN", password }
export async function createStaff(staff) {
  const res = await client.post("/admin/staff", staff);
  return res.data;
}

export async function changeStaffRole(id, role) {
  return updateStaff(id, { role });
}

// ---------- Admin: case assignment and staff access (D6 changed 2 Dec) ----------

// Give a case to a case officer (or move it to another one). Returns the updated application.
export async function assignCase(applicationId, officerId) {
  const res = await client.patch(`/applications/${applicationId}/assign`, { officerId });
  return res.data;
}

// changes = { role } and/or { suspended: true | false }
export async function updateStaff(id, changes) {
  const res = await client.patch(`/admin/staff/${id}`, changes);
  return res.data;
}

// The file itself (not JSON), so the case page can show it on screen. Returns a Blob.
// Only the owner, the assigned case officer and administrators may open it (A5).
export async function getDocumentFile(id) {
  const res = await client.get(`/documents/${id}`, { responseType: "blob" });
  return res; // client.js returns the response body, which is the Blob here
}

// PATCH /payments/:id/verify: the assigned case officer (or an admin) confirms the money arrived (D12).
// Needed before a paid application can be approved for issuance.
export async function verifyPayment(paymentId) {
  const res = await client.patch(`/payments/${paymentId}/verify`);
  return res.data;
}
