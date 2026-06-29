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

io.on("connection", (socket) => {
  socket.on("join-doc", (docId) => {
    socket.join(docId);
    socket.data.docId = docId;
    console.log("Socket id : ", socket.id, "joined doc : ", docId);
  })

  socket.on("leave-doc", (docId) => {
    socket.leave(docId);
    console.log("User Left from ", docId);
  })

  socket.on("doc-op", (data) => {
    console.log("data : ", data)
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