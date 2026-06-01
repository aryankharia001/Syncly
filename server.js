import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import { group } from "console";
import { connectMongo } from "./db/dbConfig.js";
import { Message } from "./models/messageModel.js";

const app = express();

connectMongo();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*"
    }
})

io.on("connection", (socket) => {
    console.log(`${socket.id} connected`);

    // join group we need groupid, userid
    socket.on("join-grp", async ({groupId, name}) => {
        socket.join(groupId);

        socket.data.name = name;
        socket.data.groupId = groupId;

        console.log(`${socket.data.name} joined group - ${groupId}`);

        const oldMessages = await Message.find({
            groupId
        }).
        sort({
            createdAt: 1
        });

        socket.emit("chat-history", oldMessages);

        socket.to(groupId).emit("user-joined", {
            senderId: "System",
            message: `${socket.data.name} have joined the conversation`
        })
        socket.emit("user-joined", {
            senderId: "You",
            message: "have joined the conversation"
        })

        // notify everyone that a user has joined the group
        // io.to(groupId).emit("user-joined", {
        //     name,
        //     message: `${name} has joined the conversation`,
        //     senderId: "System"
        // })
    })

    socket.on("change-name", ({name}) => {
        const oldName = socket.data.name;

        socket.data.name = name;
        socket.to(socket.data.groupId).emit("user-joined", {
            senderId: "System",
            message : "name changed"
        })

        socket.emit("user-joined", {
            senderId: "System",
            message: "Your name changed"
        })
    })


    socket.on("leave-grp", ({groupId}) => {
        socket.leave(groupId);

        socket.to(groupId).emit("user-left", {
            senderId: socket.data.name,
            message: `${socket.data.name} left the group`
        })
    })

    // when user send message we take it in this function and emit it to all users inthe room
    // we need groupId, userId, data for this
    socket.on("msg", async (data) => { // the userId is in socket itself
        try {
            const {groupId, message} = data;

            console.log("MSG : ", socket.data);

            const savedMsg = await Message.create({
                groupId,
                senderId: socket.data.name,
                message
            })

            io.to(groupId).emit("msg", {
                id: savedMsg._id,
                senderId: savedMsg.senderId,
                message: savedMsg.message,
                createdAt: savedMsg.createdAt
            })

        } catch (err) {
            console.log(err);
            socket.emit("msg-error", {
                message: "Failed to send message"
            })
        }
    })

    // when user disconnects from chat
    socket.on("disconnect", () => {
        const {groupId, name} = socket.data || {};

        if (groupId && name) {
            socket.to(groupId).emit("user-left", {
                name,
                message: `${name} left the group`
            })
        }

        console.log(`${name} gor disconnected : `, socket.data.name);
    })
})

server.listen('8000', () => {
    console.log("Server started")
})