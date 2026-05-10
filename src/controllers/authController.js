import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UsuarioModel } from "../models/Usuario.js";
import { ConductorModel } from "../models/Conductor.js";

const SALT_ROUNDS = 10;

const firmarToken = (usuario) =>
  jwt.sign(
    { id: usuario.id, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );

export const registrar = async (req, res, next) => {
  try {
    const { nombre, email, password, telefono, rol, licencia } = req.body;

    if (!nombre || !email || !password || !rol) {
      return res.status(400).json({ mensaje: "nombre, email, password y rol son obligatorios" });
    }

    if (!["pasajero", "conductor"].includes(rol)) {
      return res.status(400).json({ mensaje: "rol debe ser 'pasajero' o 'conductor'" });
    }

    if (rol === "conductor" && !licencia) {
      return res.status(400).json({ mensaje: "licencia es obligatoria para conductores" });
    }

    const existente = await UsuarioModel.buscarPorEmail(email);
    if (existente) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const usuario = await UsuarioModel.crear(nombre, email, passwordHash, telefono, rol);

    if (rol === "conductor") {
      await ConductorModel.crear(usuario.id, licencia);
    }

    const token = firmarToken(usuario);
    res.status(201).json({ token, usuario });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ mensaje: "email y password son obligatorios" });
    }

    const usuario = await UsuarioModel.buscarPorEmail(email);
    if (!usuario) {
      return res.status(401).json({ mensaje: "Credenciales inválidas" });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValido) {
      return res.status(401).json({ mensaje: "Credenciales inválidas" });
    }

    const { password_hash, ...usuarioSeguro } = usuario;
    const token = firmarToken(usuarioSeguro);
    res.json({ token, usuario: usuarioSeguro });
  } catch (err) {
    next(err);
  }
};
