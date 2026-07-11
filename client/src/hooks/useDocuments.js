import { useCallback, useEffect, useState } from "react";
import * as api from "../services/api.js";

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await api.fetchDocuments();
      setDocuments(docs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(async (name) => {
    const doc = await api.createDocument(name);
    setDocuments((current) => [doc, ...current]);
    return doc;
  }, []);

  const rename = useCallback(async (documentId, name) => {
    const updated = await api.renameDocument(documentId, name);
    setDocuments((current) =>
      current.map((doc) => (doc.documentId === documentId ? updated : doc))
    );
    return updated;
  }, []);

  const remove = useCallback(async (documentId) => {
    await api.deleteDocument(documentId);
    setDocuments((current) => current.filter((doc) => doc.documentId !== documentId));
  }, []);

  return { documents, loading, error, reload: load, create, rename, remove };
}