import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { AppDataSource } from "./config/database";
import { GameServer } from "./microservices/game/GameServer";

const app = express();
const httpServer = createServer(app);
const defaultAllowedOrigins = ["http://localhost:3000", "http://localhost:5173"];
const envAllowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...envAllowedOrigins])];
const corsAllowAll = (process.env.CORS_ALLOW_ALL || "true").toLowerCase() === "true";

const isAllowedOrigin = (origin?: string) => {
  if (!origin) return true;
  if (corsAllowAll) return true;
  return allowedOrigins.includes(origin);
};

const corsOriginHandler = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
) => {
  if (isAllowedOrigin(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error("CORS bloqueado para este origen."));
};

const io = new Server(httpServer, {
  cors: {
    origin: corsOriginHandler,
    methods: ["GET", "POST"],
  },
});

app.use(cors({ origin: corsOriginHandler }));
app.use(express.json());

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
AppDataSource.initialize().then(() => {
  console.log("Database connected");
  
  // Inicializar servidor del juego
  new GameServer(io);
  
  const PORT = process.env.PORT || 3001;
  const HOST = process.env.HOST || "0.0.0.0";
  httpServer.listen(Number(PORT), HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
    console.log(
      `CORS ${corsAllowAll ? "abierto (CORS_ALLOW_ALL=true)" : `restringido (${allowedOrigins.join(", ")})`}`
    );
  });
});
