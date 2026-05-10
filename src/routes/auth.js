import { Router } from "express";
import { registrar, login } from "../controllers/authController.js";
import { UsuarioModel } from "../models/Usuario.js";
import { verificarToken } from "../middlewares/auth.js";

const router = Router();

router.post("/registro", registrar);
router.post("/login",    login);

router.get("/me", verificarToken, async (req, res, next) => {
  try {
    const usuario = await UsuarioModel.buscarPorId(req.usuario.id);
    if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });
    res.json({ usuario });
  } catch (err) {
    next(err);
  }
});

export default router;
