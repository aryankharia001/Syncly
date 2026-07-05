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
    socket.on("join-doc", (docId) => {
      socket.join(docId);
      socket.data.docId = docId;

      // document data in documents data structure
      let documentData = documents.get(docId);
      if (!documentData) {
        documentData = {
          state : [],
          operations : [],
          processedOperations : new Set()
        };
        documents.set(docId, documentData);
      }

      socket.emit("document-state", documentData.state);
  })


  socket.on("leave-doc", (docId) => {
    socket.leave(docId);
    console.log("User Left from ", docId);
  })

  socket.on("doc-op", (data) => {
    const documentData = documents.get(data.documentId);
    
    if (documentData.processedOperations.has(data.operation.id)) return;
    documentData.state = applyOperation(
      documentData.state,
      data.operation
    )

    documentData.operations.push(data.operation);
    documentData.processedOperations.add(data.operation.id);
    
    socket.emit("operation-ack", {
      operationId : data.operation.id
    });
    
    socket.to(data.documentId).emit("doc-op", data.operation);
  })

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