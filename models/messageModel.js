import mongoose, { mongo } from "mongoose";

const messageSchema = mongoose.Schema({
    groupId: {
        type : String,
    },
    senderId: {
        type: String
    },
    message: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
})

export const Message = mongoose.model("Message", messageSchema);