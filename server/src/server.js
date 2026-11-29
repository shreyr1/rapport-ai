import dotenv from "dotenv";
import { fileURLToPath } from "url";
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

import app from "./app.js";
import { connectDB, disconnectDB } from "./configs/db.js";

const PORT = Number(process.env.PORT || 5000);
const NODE_ENV = process.env.NODE_ENV || "development";
let server;

const startServer = async () => {
    await connectDB();

    server = app.listen(PORT, () => {
        console.log(
            `Server is Running at http://localhost:${PORT} (${NODE_ENV})`
        );
    });
};

const gracefulShutdown = async (signal) => {
    console.log(`\n[SERVER] ${signal} received. Shutting down gracefully...`);
    if (server) {
        server.close(async () => {
            await disconnectDB();
            process.exit(0);
        });
    } else {
        await disconnectDB();
        process.exit(0);
    }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();
