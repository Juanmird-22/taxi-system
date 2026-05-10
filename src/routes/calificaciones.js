import { Router } from "express";
import {
  calificar,
  obtenerCalificaciones,
} from "../controllers/calificacionController.js";
import { verificarToken } from "../middlewares/auth.js";

const router = Router();

router.use(verificarToken);

router.post("/",                          calificar);
router.get("/conductor/:conductorId",     obtenerCalificaciones);

export default router;
