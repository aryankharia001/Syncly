import { Server } from "socket.io";
import { applyOperation } from "../../shared/crdt.js";
import DocumentModel from "../models/DocumentModel.js";

export const documents = new Map();

async function handleJoinDoc(socket, { docId, lastServerSeq, isReconnect }) {
    socket.join(docId);
    socket.data.docId = docId;

    // document data in documents data structure
    let documentData = documents.get(docId);
    if (!documentData) {
        const savedDoc = await DocumentModel.findOne({ documentId: docId });

        if (savedDoc) {
            documentData = {
                state: savedDoc.state,
                operations: savedDoc.operations,
                processedOperations: new Set(savedDoc.processedOperations),
                globalServerSeq: savedDoc.globalServerSeq
            };
        } else {
            documentData = {
                state: [],
                operations: [],
                processedOperations: new Set(),
                globalServerSeq: 1
            };
        }
        documents.set(docId, documentData);
    }

    // sending only missed operations to the client
    const missedOps = documentData.operations.filter(
        (operation) => operation.serverSeq > lastServerSeq
    );

    if (isReconnect) {
        // sending missed ops to the client
        socket.emit("missed-ops", missedOps);
        socket.emit("sync-complete");
    } else {
        // sending whole doc coz new user joins in
        socket.emit("document-state", {
            state: documentData.state,
            latestServerSeq: documentData.globalServerSeq - 1
        });
    }
}

function handleLeaveDoc(socket, docId) {
    socket.leave(docId);
}

async function handleDocOp(socket, data) {
    const documentData = documents.get(data.documentId);
    if (!documentData) return;

    // setting serverseq in the operation from the client
    data.operation.serverSeq = documentData.globalServerSeq++;

    if (documentData.processedOperations.has(data.operation.id)) return;

    documentData.state = applyOperation(documentData.state, data.operation);

    documentData.operations.push(data.operation);
    documentData.processedOperations.add(data.operation.id);

    // update schema doc after modification in documentdata
    await DocumentModel.findOneAndUpdate(
        { documentId: data.documentId },
        {
            documentId: data.documentId,
            state: documentData.state,
            operations: documentData.operations,
            processedOperations: [...documentData.processedOperations],
            globalServerSeq: documentData.globalServerSeq
        },
        { upsert: true }
    );

    socket.emit("operation-ack", {
        operationId: data.operation.id,
        serverSeq: data.operation.serverSeq
    });

    socket.to(data.documentId).emit("doc-op", data.operation);
}

function handleDisconnect(socket) {
    if (socket.data.docId) {
        socket.leave(socket.data.docId);
    }
}

export function initSocket(server) {
    const io = new Server(server, {
        cors: {
            origin: "*"
        }
    });

    io.on("connection", (socket) => {
        socket.on("join-doc", (payload) => handleJoinDoc(socket, payload));
        socket.on("leave-doc", (docId) => handleLeaveDoc(socket, docId));
        socket.on("doc-op", (data) => handleDocOp(socket, data));
        socket.on("disconnect", () => handleDisconnect(socket));
    });

    return io;
}