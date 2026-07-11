import { createDocumentService, 
         deleteDocumentService, 
         getDocumentService, 
         listDocumentsService, 
         renameDocumentService } from "../services/documentService.js";

export async function getDocuments(req, res) {
    const docs = await listDocumentsService();
    res.json(docs);
}

export async function getDocument(req, res) {
    const doc = await getDocumentService(req.params.documentId);
    if (!doc) return res.status(404).json({ error: "Document not found" });
    res.json(doc);
}

export async function postDocument(req, res) {
    const doc = await createDocumentService(req.body?.name);
    res.status(201).json(doc);
}

export async function patchDocument(req, res) {
    const doc = await renameDocumentService(req.params.documentId, req.body?.name);
    if (!doc) return res.status(404).json({ error: "Document not found" });
    res.json(doc);
}

export async function removeDocument(req, res) {
    const deleted = await deleteDocumentService(req.params.documentId);
    if (!deleted) return res.status(404).json({ error: "Document not found" });
    res.status(204).end();
}