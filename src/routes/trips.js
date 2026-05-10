// Rutas de viajes
// POST   /api/trips/           — solicitar un viaje (pasajero)
// PATCH  /api/trips/:id/accept — aceptar un viaje (conductor)
// PATCH  /api/trips/:id/complete — marcar viaje completado (conductor)
// PATCH  /api/trips/:id/cancel  — cancelar un viaje (pasajero o conductor)
// GET    /api/trips/history     — historial de viajes del pasajero autenticado

import { Router } from "express";
import {
  requestTrip,
  acceptTrip,
  completeTrip,
  cancelTrip,
  getTripHistory,
} from "../controllers/tripController.js";
import { authenticate, requireRole } from "../middlewares/auth.js";

const router = Router();

router.use(authenticate);

router.post("/", requireRole("passenger"), requestTrip);
router.patch("/:id/accept", requireRole("driver"), acceptTrip);
router.patch("/:id/complete", requireRole("driver"), completeTrip);
router.patch("/:id/cancel", cancelTrip);
router.get("/history", requireRole("passenger"), getTripHistory);

export default router;
