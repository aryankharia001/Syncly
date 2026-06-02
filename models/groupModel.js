import mongoose from 'mongoose';

const groupSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    }
}, {timestamps: true})

export const Group = mongoose.model("Group", groupSchema);