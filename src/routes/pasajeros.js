import { Router } from "express";
import {
  obtenerConductoresDisponibles,
  verPerfilConductor,
} from "../controllers/pasajeroController.js";
import { verificarToken } from "../middlewares/auth.js";

const router = Router();

router.use(verificarToken);

router.get("/conductores-disponibles", obtenerConductoresDisponibles);
router.get("/conductor/:id",           verPerfilConductor);

export default router;
