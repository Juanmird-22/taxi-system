// Rutas de conductores
// PUT  /api/drivers/location  — actualizar coordenadas GPS (conductor)
// PUT  /api/drivers/status    — cambiar estado: available | busy | offline
// GET  /api/drivers/nearby    — obtener conductores disponibles cercanos (pasajero)
//       query params: lat, lng, radius (km, opcional, default 5)

import { Router } from "express";
import {
  updateLocation,
  updateStatus,
  getNearbyDrivers,
} from "../controllers/driverController.js";
import { authenticate, requireRole } from "../middlewares/auth.js";

const router = Router();

router.use(authenticate);

router.put("/location", requireRole("driver"), updateLocation);
router.put("/status", requireRole("driver"), updateStatus);
router.get("/nearby", requireRole("passenger"), getNearbyDrivers);

export default router;
