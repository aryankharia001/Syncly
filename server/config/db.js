import mongoose from "mongoose";

export async function connectDb() {
    await mongoose.connect("mongodb://127.0.0.1:27017/syncly");
    console.log("Db connected")
}