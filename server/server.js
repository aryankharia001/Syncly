const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();

app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

const documents = new Map();

const applyOperation = (document, op) => {
          const newDoc = [...document];

          const index = newDoc.findIndex((item) => item.id === op.afterId);
          const newCharacter = {
            id: op.id,
            actorId: op.actorId,
            char: op.character,
            deleted: false
          }
          const delIndex = newDoc.findIndex((item) => item.id === op.targetId);
          
          if (op.type === "insert") {
            const insertIndex = index === -1 ? 0 : index+1;
            newDoc.splice(insertIndex,0, newCharacter);
          }
          if (delIndex !== -1 && op.type === "delete") {
              newDoc[delIndex].deleted = true;
          }

          return newDoc;
    }

    
    io.on("connection", (socket) => {
      socket.on("join-doc", (docId) => {
        socket.join(docId);
    socket.data.docId = docId;
    
  let currentDoc = documents.get(docId);
  if (!currentDoc) {
    currentDoc = [];
    documents.set(docId, currentDoc)
  }

  socket.emit("document-state", currentDoc);
    console.log("Socket id : ", socket.id, "joined doc : ", docId);
  })


  socket.on("leave-doc", (docId) => {
    socket.leave(docId);
    console.log("User Left from ", docId);
  })

  socket.on("doc-op", (data) => {
    const currentDoc = documents.get(data.documentId) ?? [];
    const updatedDoc = applyOperation(currentDoc, data.operation);
    documents.set(data.documentId, updatedDoc);
    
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