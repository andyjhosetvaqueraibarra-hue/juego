"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const database_1 = require("./config/database");
const GameServer_1 = require("./microservices/game/GameServer");
const app = (0, express_1.default)();
const httpServer = (0, http_1.createServer)(app);
const defaultAllowedOrigins = ["http://localhost:3000", "http://localhost:5173"];
const envAllowedOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...envAllowedOrigins])];
const corsAllowAll = (process.env.CORS_ALLOW_ALL || "true").toLowerCase() === "true";
const isAllowedOrigin = (origin) => {
    if (!origin)
        return true;
    if (corsAllowAll)
        return true;
    return allowedOrigins.includes(origin);
};
const corsOriginHandler = (origin, callback) => {
    if (isAllowedOrigin(origin)) {
        callback(null, true);
        return;
    }
    callback(new Error("CORS bloqueado para este origen."));
};
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: corsOriginHandler,
        methods: ["GET", "POST"],
    },
});
app.use((0, cors_1.default)({ origin: corsOriginHandler }));
app.use(express_1.default.json());
// Microservicio de autenticación simple
app.post("/api/auth/register", async (req, res) => {
    // Implementar registro
    res.json({ message: "Registered" });
});
app.post("/api/auth/login", async (req, res) => {
    // Implementar login
    res.json({ token: "fake-jwt-token" });
});
// Inicializar base de datos
database_1.AppDataSource.initialize().then(() => {
    console.log("Database connected");
    // Inicializar servidor del juego
    new GameServer_1.GameServer(io);
    const PORT = process.env.PORT || 3001;
    const HOST = process.env.HOST || "0.0.0.0";
    httpServer.listen(Number(PORT), HOST, () => {
        console.log(`Server running on http://${HOST}:${PORT}`);
        console.log(`CORS ${corsAllowAll ? "abierto (CORS_ALLOW_ALL=true)" : `restringido (${allowedOrigins.join(", ")})`}`);
    });
});
//# sourceMappingURL=index.js.map