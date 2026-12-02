import client from "./client";

// Document endpoints (API.md, "How a file gets onto an application", Person 6).

export async function uploadDocuments(serviceSlug, fieldName, files) {
  // Files can't travel as JSON, so we send a FormData ("multipart/form-data").
  // Order matters: the server reads serviceSlug and fieldName before the files arrive.
  const form = new FormData();
  form.append("serviceSlug", serviceSlug);
  form.append("fieldName", fieldName);
  for (const file of files) form.append("files", file);

  const res = await client.post("/documents", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.documents; // -> [{ id, fieldName, originalName, mimeType, sizeBytes, uploadedAt }]
}

export async function deleteDocument(id) {
  await client.delete(`/documents/${id}`);
}