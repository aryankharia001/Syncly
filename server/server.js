import express from "express";
import http from "http";
import cors from "cors";
import { connectDb } from "./config/db.js";
import { initSocket } from "./socket/index.js";
import documentRoutes from "./routes/documentRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/documents", documentRoutes);

const server = http.createServer(app);

initSocket(server);

await connectDb();

server.listen(3000, () => {
    console.log("server running on port 3000");
});