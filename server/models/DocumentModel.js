import mongoose from "mongoose";

const OperationSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true
        },
        actorId: {
            type: String,
            required: true
        },
        serverSeq: {
            type: Number,
            required: true
        },
        type: {
            type: String,
            required: true
        },
        character: String,
        afterId: String,
        targetId: String
    },
    {_id: false}
)

const CharacterSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true
        },
        actorId: {
            type: String,
            required: true
        },
        char: {
            type: String,
            required: true
        },
        parentId: String,
        deleted: {
            type: Boolean,
            default: false
        }
    },
    {_id: false}
);

const DocumentSchema = new mongoose.Schema(
    {
        documentId: {
            type: String,
            required: true,
            unique: true
        },
        operations: {
            type: [OperationSchema],
            default: []
        },
        state: {
            type: [CharacterSchema]
        },
        processedOperations: {
            type: [String],
            default: []
        },
        globalServerSeq: {
            type: Number,
            default: 1
        }
    }
)

export default mongoose.model("Document", DocumentSchema);