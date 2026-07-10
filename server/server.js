import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { applyOperation } from "../shared/crdt.js";
import { connectDb } from "./config/db.js";
import DocumentModel from "./models/DocumentModel.js";
console.log(DocumentModel.schema.obj);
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
    socket.on("join-doc", async ({docId, lastServerSeq, isReconnect}) => {
      console.log("join started");
      socket.join(docId);
      socket.data.docId = docId;

      // document data in documents data structure
      let documentData = documents.get(docId);
      if (!documentData) {

        let savedDoc = await DocumentModel.findOne({
          documentId: docId
        });

        if (savedDoc) {
          documentData = {
            state : savedDoc.state,
            operations: savedDoc.operations,
            processedOperations: new Set(savedDoc.processedOperations),
            globalServerSeq: savedDoc.globalServerSeq
          }
        } else {

          documentData = {
            state : [],
            operations : [],
            processedOperations : new Set(),
            globalServerSeq: 1
          };
        }
        documents.set(docId, documentData);
        console.log("join finished");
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
  socket.on("doc-op", async (data) => {
    console.log("received op");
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

    // update schema doc after modification in documentdata
    await DocumentModel.findOneAndUpdate(
      {
        documentId: data.documentId
      },
      {
        documentId: data.documentId,
        state: documentData.state,
        operations: documentData.operations,
        processedOperations: [...documentData.processedOperations],
        globalServerSeq: documentData.globalServerSeq
      },
      {
        upsert: true
      }
    )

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

await connectDb();

server.listen(3000, () => {
  console.log("server running");
});