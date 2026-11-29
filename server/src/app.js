import dotenv from "dotenv";
import { fileURLToPath } from "url";
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import orgAuthRoutes from "./modules/orgAuth/orgAuth.routes.js";
import orgTeamsRoutes from "./modules/orgTeams/orgTeams.routes.js";
import memberAuthRoutes from "./modules/memberAuth/memberAuth.routes.js";
import {
    globalErrorHandler,
    notFoundHandler,
} from "./shared/middlewares/error.middleware.js";
import { sanitizeInputs } from "./shared/middlewares/sanitize.middleware.js";

const app = express();

// Trust first proxy (required for rate limiting & secure cookies behind AWS ALB / Nginx)
app.set("trust proxy", 1);

// Security HTTP Headers
app.use(helmet());

// Strict CORS with Credentials for HttpOnly JWT Cookies
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// Body & Cookie Parsers (2mb allows up to 500-row CSV bulk JSON imports safely)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());

// Global Input Sanitization (NoSQL Injection, Prototype Pollution, Null Bytes)
app.use(sanitizeInputs);

// Health Check Endpoint
app.get("/api/health", (_req, res) => {
    res.status(200).json({
        success: true,
        service: "rapport-ai-org-auth",
        environment: process.env.NODE_ENV || "development",
        timestamp: new Date().toISOString(),
    });
});

// Organisation Auth, Teams & Member Room Auth Routes
app.use("/api/auth", orgAuthRoutes);
app.use("/api/org/teams", orgTeamsRoutes);
app.use("/api/member-auth", memberAuthRoutes);

// 404 & Global Error Handler
app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
