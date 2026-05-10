import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import pool from "./config/database.js";
import redisClient from "./config/redis.js";
import { initDB } from "./config/initDB.js";
import { initSockets } from "./sockets/index.js";
import authRoutes           from "./routes/auth.js";
import conductoresRoutes    from "./routes/conductores.js";
import pasejerosRoutes      from "./routes/pasajeros.js";
import viajesRoutes         from "./routes/viajes.js";
import calificacionesRoutes from "./routes/calificaciones.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: ORIGIN, methods: ["GET", "POST"] },
});

app.use(cors({ origin: ORIGIN }));
app.use(express.json());

app.use("/api/auth",           authRoutes);
app.use("/api/conductores",    conductoresRoutes);
app.use("/api/pasajeros",      pasejerosRoutes);
app.use("/api/viajes",         viajesRoutes);
app.use("/api/calificaciones", calificacionesRoutes);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use(errorHandler);

async function startServer() {
  try {
    await pool.query("SELECT 1");
    console.log("[PostgreSQL] Conexión exitosa");
  } catch (err) {
    console.error("[PostgreSQL] Error al conectar:", err.message);
    process.exit(1);
  }

  try {
    await initDB();
  } catch (err) {
    console.error("[DB] Error al inicializar esquema:", err.message);
    process.exit(1);
  }

  try {
    await redisClient.connect();
    console.log("[Redis] Conexión exitosa");
  } catch (err) {
    console.error("[Redis] Error al conectar:", err.message);
    process.exit(1);
  }

  initSockets(io);

  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`\n[Servidor] Corriendo en http://localhost:${PORT}`);
    console.log("[CORS]     Origen permitido:", ORIGIN);
    console.log("\n[Rutas disponibles]");
    console.log("  POST   /api/auth/registro");
    console.log("  POST   /api/auth/login");
    console.log("  GET    /api/auth/me");
    console.log("  GET    /api/conductores/perfil");
    console.log("  PUT    /api/conductores/disponibilidad");
    console.log("  GET    /api/conductores/formas-pago");
    console.log("  POST   /api/conductores/formas-pago");
    console.log("  GET    /api/pasajeros/conductores-disponibles");
    console.log("  GET    /api/pasajeros/conductor/:id");
    console.log("  POST   /api/viajes");
    console.log("  GET    /api/viajes/historial");
    console.log("  PATCH  /api/viajes/:id/responder");
    console.log("  PATCH  /api/viajes/:id/finalizar");
    console.log("  POST   /api/calificaciones");
    console.log("  GET    /api/calificaciones/conductor/:conductorId");
    console.log("  GET    /health\n");
  });
}

startServer();

export { io };
