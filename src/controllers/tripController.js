// Controlador de viajes
// CRUD de viajes: solicitar, aceptar, completar y cancelar
// Emite eventos de Socket.IO para notificaciones en tiempo real

import { TripModel } from "../models/Trip.js";
import { DriverModel } from "../models/Driver.js";
import { io } from "../index.js";

export const requestTrip = async (req, res, next) => {
  try {
    const { originLat, originLng, destLat, destLng } = req.body;
    const trip = await TripModel.create({
      passengerId: req.user.id,
      originLat,
      originLng,
      destLat,
      destLng,
    });

    // Notifica a conductores disponibles en el área
    const nearbyDrivers = await DriverModel.findAvailableNear({
      lat: originLat,
      lng: originLng,
    });
    nearbyDrivers.forEach((driver) => {
      io.to(`driver:${driver.id}`).emit("trip:new_request", trip);
    });

    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
};

export const acceptTrip = async (req, res, next) => {
  try {
    const trip = await TripModel.accept({
      tripId: req.params.id,
      driverId: req.user.driverId,
    });
    if (!trip) return res.status(409).json({ message: "Viaje no disponible" });

    // Notifica al pasajero que un conductor aceptó
    io.to(`passenger:${trip.passenger_id}`).emit("trip:accepted", trip);

    res.json({ trip });
  } catch (err) {
    next(err);
  }
};

export const completeTrip = async (req, res, next) => {
  try {
    const { fare } = req.body;
    const trip = await TripModel.complete({ tripId: req.params.id, fare });
    if (!trip) return res.status(404).json({ message: "Viaje no encontrado" });

    io.to(`passenger:${trip.passenger_id}`).emit("trip:completed", trip);

    res.json({ trip });
  } catch (err) {
    next(err);
  }
};

export const cancelTrip = async (req, res, next) => {
  try {
    const trip = await TripModel.cancel(req.params.id);
    if (!trip) return res.status(404).json({ message: "Viaje no encontrado" });

    io.to(`passenger:${trip.passenger_id}`).emit("trip:cancelled", trip);
    if (trip.driver_id) {
      io.to(`driver:${trip.driver_id}`).emit("trip:cancelled", trip);
    }

    res.json({ trip });
  } catch (err) {
    next(err);
  }
};

export const getTripHistory = async (req, res, next) => {
  try {
    const trips = await TripModel.historyByPassenger(req.user.id);
    res.json({ trips });
  } catch (err) {
    next(err);
  }
};
