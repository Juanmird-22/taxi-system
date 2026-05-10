import jwt from "jsonwebtoken";
import redisClient from "../config/redis.js";

// TTL en segundos para la presencia del conductor en Redis
const CONDUCTOR_TTL = 60;

const redisKey = (conductorId) => `conductor:${conductorId}`;

export const initSockets = (io) => {
  // ── Autenticación JWT en cada handshake ───────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Token requerido"));

    try {
      socket.usuario = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error("Token inválido"));
    }
  });

  // ── Conexión ──────────────────────────────────────────────────────────────
  io.on("connection", (socket) => {
    const { id: usuarioId, rol } = socket.usuario;

    // Los pasajeros se unen a su sala privada automáticamente al conectar
    if (rol === "pasajero") {
      socket.join(`pasajero:${usuarioId}`);
    }

    console.log(`[Socket] Conectado — usuario ${usuarioId} rol=${rol} (${socket.id})`);

    // ── conductor:conectar ─────────────────────────────────────────────────
    // Payload: { conductorId, latitud, longitud }
    // Guarda presencia en Redis y notifica a todos los clientes
    socket.on("conductor:conectar", async ({ conductorId, latitud, longitud }) => {
      try {
        socket.conductorId = conductorId;
        socket.join(`conductor:${conductorId}`);

        await redisClient.setEx(
          redisKey(conductorId),
          CONDUCTOR_TTL,
          JSON.stringify({ conductorId, latitud, longitud, disponible: true })
        );

        io.emit("conductores:actualizar", { conductorId, latitud, longitud, disponible: true });
        console.log(`[Socket] Conductor ${conductorId} registrado en Redis`);
      } catch (err) {
        console.error("[Socket] conductor:conectar error:", err.message);
      }
    });

    // ── conductor:ubicacion ────────────────────────────────────────────────
    // Payload: { conductorId, latitud, longitud }
    // Actualiza Redis y broadcast a todos
    socket.on("conductor:ubicacion", async ({ conductorId, latitud, longitud }) => {
      try {
        // Preserva los campos previos (disponible, etc.) y solo actualiza coordenadas
        const prev = await redisClient.get(redisKey(conductorId));
        const datos = prev ? JSON.parse(prev) : { conductorId };

        await redisClient.setEx(
          redisKey(conductorId),
          CONDUCTOR_TTL,
          JSON.stringify({ ...datos, latitud, longitud })
        );

        io.emit("conductores:actualizar", { conductorId, latitud, longitud });
      } catch (err) {
        console.error("[Socket] conductor:ubicacion error:", err.message);
      }
    });

    // ── viaje:solicitar ────────────────────────────────────────────────────
    // Payload: { conductorId, pasajeroId, origen }
    // Redirige la solicitud a la sala privada del conductor
    socket.on("viaje:solicitar", ({ conductorId, pasajeroId, origen }) => {
      io.to(`conductor:${conductorId}`).emit("viaje:nueva-solicitud", {
        pasajeroId,
        origen,
      });
    });

    // ── viaje:respuesta ────────────────────────────────────────────────────
    // Payload: { viajeId, aceptado, pasajeroId }
    // Redirige la respuesta del conductor a la sala privada del pasajero
    socket.on("viaje:respuesta", ({ viajeId, aceptado, pasajeroId }) => {
      io.to(`pasajero:${pasajeroId}`).emit("viaje:conductor-respondio", {
        viajeId,
        aceptado,
      });
    });

    // ── disconnect ─────────────────────────────────────────────────────────
    socket.on("disconnect", async () => {
      const { conductorId } = socket;
      if (conductorId) {
        try {
          await redisClient.del(redisKey(conductorId));
          io.emit("conductores:actualizar", { conductorId, disponible: false });
          console.log(`[Socket] Conductor ${conductorId} eliminado de Redis`);
        } catch (err) {
          console.error("[Socket] disconnect error:", err.message);
        }
      }
      console.log(`[Socket] Desconectado — usuario ${usuarioId} (${socket.id})`);
    });
  });
};
