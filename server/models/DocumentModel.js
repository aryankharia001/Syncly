import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
    {
        documentId: {
            type: String,
            required: true,
            unique: true
        },
        name: {
            type: String,
            default: "Syncly Untitled"
        },
        state: {
            type: Array,
            default: []
        },
        operations: {
            type: Array,
            default: []
        },
        processedOperations: {
            type: Array,
            default: []
        },
        globalServerSeq: {
            type: Number,
            default: 1
        }
    },
    {
        timestamps: true
    }
);

const DocumentModel = mongoose.model("Document", documentSchema);

export default DocumentModel;