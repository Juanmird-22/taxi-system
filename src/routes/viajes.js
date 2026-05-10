import { Router } from "express";
import {
  solicitarViaje,
  responderSolicitud,
  finalizarViaje,
  obtenerHistorial,
} from "../controllers/viajeController.js";
import { verificarToken } from "../middlewares/auth.js";

const router = Router();

router.use(verificarToken);

router.post("/",                solicitarViaje);
router.get("/historial",        obtenerHistorial);
router.patch("/:id/responder",  responderSolicitud);
router.patch("/:id/finalizar",  finalizarViaje);

export default router;
