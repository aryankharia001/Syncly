import mongoose from "mongoose";

const MONGODB_URI = "mongodb://127.0.0.1:27017/syncly";

export async function connectDb() {
    await mongoose.connect(MONGODB_URI);
    console.log("Db connected");
}