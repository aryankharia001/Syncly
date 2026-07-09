import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { applyOperation } from "../shared/crdt.js";

const app = express();

app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

const documents = new Map();
    
  io.on("connection", (socket) => {

    // on doc join
    socket.on("join-doc", ({docId, lastServerSeq, isReconnect}) => {
      socket.join(docId);
      socket.data.docId = docId;

      // document data in documents data structure
      let documentData = documents.get(docId);
      if (!documentData) {
        documentData = {
          state : [],
          operations : [],
          processedOperations : new Set(),
          globalServerSeq: 1
        };
        documents.set(docId, documentData);
      }

      // sending only missed operations to the client
      const missedOps = documentData.operations.filter(
        operation => operation.serverSeq > lastServerSeq
      );

      // sending missed ops to the client
      if (isReconnect) {
        socket.emit("missed-ops", missedOps);

        socket.emit("sync-complete");
      }

      // sending whole doc coz new user joins in
      else {
        socket.emit("document-state", {
          state : documentData.state,
          latestServerSeq : documentData.globalServerSeq - 1
        });
      }
  })


  // on leave
  socket.on("leave-doc", (docId) => {
    socket.leave(docId);
    console.log("User Left from ", docId);
  })

  // receiving op from client
  socket.on("doc-op", (data) => {
    const documentData = documents.get(data.documentId);
    
    // setting serverseq in the operation from the client
    data.operation.serverSeq = documentData.globalServerSeq++;
    
    if (documentData.processedOperations.has(data.operation.id)) return;
    documentData.state = applyOperation(
      documentData.state,
      data.operation
    )

    documentData.operations.push(data.operation);
    documentData.processedOperations.add(data.operation.id);
    
    socket.emit("operation-ack", {
      operationId : data.operation.id,
      serverSeq : data.operation.serverSeq
    });
    
    socket.to(data.documentId).emit("doc-op", data.operation);
  })

  // on disconnect
  socket.on("disconnect", () => {
    if (socket.data.docId) {
      socket.leave(socket.data.docId);
      console.log("auto left")
    }
  })
})

server.listen(3000, () => {
  console.log("server running");
});