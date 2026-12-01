import client from "./client";

// Citizen application endpoints, from the "Application endpoints" section of API.md.

export async function submitApplication(serviceSlug, formData) {
  const res = await client.post("/applications", { serviceSlug, formData });
  return res.data; // -> { id, referenceNo, status, currentStep, fee }
}

export async function getMyApplications() {
  const res = await client.get("/applications/mine");
  return res.data; // -> [{ id, referenceNo, status, currentStep, createdAt, service: { name, slug } }]
}

export async function getApplication(referenceNo) {
  const res = await client.get(`/applications/${referenceNo}`);
  return res.data;
}