import { randomUUID } from "crypto";
import DocumentModel from "../models/DocumentModel.js";
import { documents } from "../socket/index.js";

export async function listDocumentsService() {
    const docs = await DocumentModel.find({}, "documentId name updatedAt createdAt").sort({
        updatedAt: -1
    });

    return docs.map((doc) => ({
        documentId: doc.documentId,
        name: doc.name,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt
    }));
}

export async function getDocumentService(documentId) {
    const doc = await DocumentModel.findOne({ documentId }, "documentId name updatedAt createdAt");
    if (!doc) return null;

    return {
        documentId: doc.documentId,
        name: doc.name,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt
    };
}

export async function createDocumentService(name) {
    const documentId = randomUUID();

    const doc = await DocumentModel.create({
        documentId,
        name: name?.trim() || "Untitled Document",
        state: [],
        operations: [],
        processedOperations: [],
        globalServerSeq: 1
    });

    return {
        documentId: doc.documentId,
        name: doc.name,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt
    };
} 

export async function renameDocumentService(documentId, name) {
    const doc = await DocumentModel.findOneAndUpdate(
        { documentId },
        { name: name?.trim() || "Untitled Document" },
        { new: true }
    );

    if (!doc) return null;

    // keep the in-memory cache used by the socket layer in sync
    const cached = documents.get(documentId);
    if (cached) cached.name = doc.name;

    return {
        documentId: doc.documentId,
        name: doc.name,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt
    };
}

export async function deleteDocumentService(documentId) {
    const result = await DocumentModel.deleteOne({ documentId });

    // drop it from the live in-memory cache too, if present
    documents.delete(documentId);

    return result.deletedCount > 0;
}