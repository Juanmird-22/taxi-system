import { ConductorModel } from "../models/Conductor.js";
import { query } from "../config/index.js";

const TIPOS_PAGO_VALIDOS = ["efectivo", "tarjeta", "transferencia"];

// Devuelve el perfil completo del conductor autenticado
export const obtenerPerfil = async (req, res, next) => {
  try {
    const conductor = await ConductorModel.buscarPorUsuarioId(req.usuario.id);
    if (!conductor) {
      return res.status(404).json({ mensaje: "Perfil de conductor no encontrado" });
    }
    res.json({ conductor });
  } catch (err) {
    next(err);
  }
};

// Cambia el campo disponible del conductor autenticado
export const actualizarDisponibilidad = async (req, res, next) => {
  try {
    const { disponible } = req.body;
    if (typeof disponible !== "boolean") {
      return res.status(400).json({ mensaje: "disponible debe ser true o false" });
    }

    const { rows } = await query(
      `UPDATE conductores
       SET disponible = $1
       WHERE usuario_id = $2
       RETURNING id, disponible, latitud, longitud, activo_en`,
      [disponible, req.usuario.id]
    );

    if (!rows[0]) {
      return res.status(404).json({ mensaje: "Perfil de conductor no encontrado" });
    }
    res.json({ conductor: rows[0] });
  } catch (err) {
    next(err);
  }
};

// Agrega una forma de pago al perfil del conductor autenticado
export const agregarFormaPago = async (req, res, next) => {
  try {
    const { tipo, descripcion } = req.body;

    if (!tipo) {
      return res.status(400).json({ mensaje: "tipo es obligatorio" });
    }
    if (!TIPOS_PAGO_VALIDOS.includes(tipo)) {
      return res.status(400).json({
        mensaje: `tipo debe ser uno de: ${TIPOS_PAGO_VALIDOS.join(", ")}`,
      });
    }

    // INSERT usando subquery para evitar un round-trip extra
    const { rows } = await query(
      `INSERT INTO formas_pago (conductor_id, tipo, descripcion)
       SELECT id, $2, $3 FROM conductores WHERE usuario_id = $1
       RETURNING *`,
      [req.usuario.id, tipo, descripcion ?? null]
    );

    if (!rows[0]) {
      return res.status(404).json({ mensaje: "Perfil de conductor no encontrado" });
    }
    res.status(201).json({ forma_pago: rows[0] });
  } catch (err) {
    next(err);
  }
};

// Lista las formas de pago activas del conductor autenticado
export const obtenerFormasPago = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT fp.id, fp.tipo, fp.descripcion, fp.activo
       FROM formas_pago fp
       JOIN conductores c ON c.id = fp.conductor_id
       WHERE c.usuario_id = $1 AND fp.activo = TRUE
       ORDER BY fp.id`,
      [req.usuario.id]
    );
    res.json({ formas_pago: rows });
  } catch (err) {
    next(err);
  }
};
