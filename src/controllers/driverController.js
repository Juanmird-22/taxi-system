// Controlador de conductores
// Gestiona la ubicación en tiempo real, el estado de disponibilidad
// y la consulta de conductores cercanos para el mapa del pasajero

import { DriverModel } from "../models/Driver.js";

export const updateLocation = async (req, res, next) => {
  try {
    const { lat, lng } = req.body;
    const updated = await DriverModel.updateLocation({
      driverId: req.user.driverId,
      lat,
      lng,
    });
    res.json({ location: updated });
  } catch (err) {
    next(err);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ["available", "busy", "offline"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Estado inválido" });
    }
    const updated = await DriverModel.updateStatus({
      driverId: req.user.driverId,
      status,
    });
    res.json({ driver: updated });
  } catch (err) {
    next(err);
  }
};

export const getNearbyDrivers = async (req, res, next) => {
  try {
    const { lat, lng, radius } = req.query;
    const drivers = await DriverModel.findAvailableNear({
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      radiusKm: radius ? parseFloat(radius) : 5,
    });
    res.json({ drivers });
  } catch (err) {
    next(err);
  }
};
