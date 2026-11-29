import mongoose from "mongoose";

export const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/rapport-ai";
        mongoose.set("strictQuery", true);
        const conn = await mongoose.connect(mongoUri, {
            autoIndex: process.env.NODE_ENV !== "production",
        });
        console.log(`DB MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
    } catch (error) {
        console.error("DB MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

export const disconnectDB = async () => {
    await mongoose.connection.close();
    console.log("DB MongoDB connection closed");
};
