// Eventos de Socket.IO relacionados con viajes
// El conductor emite su ubicación GPS en tiempo real mientras tiene un viaje activo
// El pasajero recibe las actualizaciones de posición del conductor asignado

import { DriverModel } from "../models/Driver.js";
import { TripModel } from "../models/Trip.js";
import { redis } from "../config/index.js";

// TTL en segundos para la ubicación del conductor en Redis
const LOCATION_TTL = 30;

export const registerTripEvents = (io, socket) => {
  const { role, driverId, id: userId } = socket.user;

  // Solo los conductores emiten ubicación
  if (role !== "driver") return;

  // driver:location — payload: { tripId, lat, lng }
  socket.on("driver:location", async ({ tripId, lat, lng }) => {
    try {
      // Persiste en Redis para lecturas rápidas y en DB para historial
      await redis.setEx(`driver:${driverId}:location`, LOCATION_TTL, JSON.stringify({ lat, lng }));
      await DriverModel.updateLocation({ driverId, lat, lng });

      const trip = await TripModel.findById(tripId);
      if (!trip || trip.driver_id !== driverId) return;

      // Reenvía la ubicación al pasajero del viaje activo
      io.to(`passenger:${trip.passenger_id}`).emit("driver:location_update", {
        driverId,
        lat,
        lng,
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error("Error actualizando ubicación:", err);
    }
  });

  // driver:arrived — notifica al pasajero que el conductor llegó al origen
  socket.on("driver:arrived", async ({ tripId }) => {
    const trip = await TripModel.findById(tripId);
    if (trip?.driver_id === driverId) {
      io.to(`passenger:${trip.passenger_id}`).emit("driver:arrived");
    }
  });
};
