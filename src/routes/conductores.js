import { Router } from "express";
import {
  obtenerPerfil,
  actualizarDisponibilidad,
  agregarFormaPago,
  obtenerFormasPago,
} from "../controllers/conductorController.js";
import { verificarToken } from "../middlewares/auth.js";

const router = Router();

router.use(verificarToken);

router.get("/perfil",          obtenerPerfil);
router.put("/disponibilidad",  actualizarDisponibilidad);
router.get("/formas-pago",     obtenerFormasPago);
router.post("/formas-pago",    agregarFormaPago);

export default router;
