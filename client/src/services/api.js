const SERVER_URL = import.meta.env.VITE_SERVER_URL;
const BASE_URL = `${SERVER_URL}/api/documents`;

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Something went wrong. Please try again.");
  }
  if (response.status === 204) return null;
  return response.json();
}

export function fetchDocuments() {
  return request(BASE_URL);
}

export function fetchDocument(documentId) {
  return request(`${BASE_URL}/${documentId}`);
}

export function createDocument(name) {
  return request(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });
}

export function renameDocument(documentId, name) {
  return request(`${BASE_URL}/${documentId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });
}

export function deleteDocument(documentId) {
  return request(`${BASE_URL}/${documentId}`, {
    method: "DELETE"
  });
}