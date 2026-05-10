import { ConductorModel } from "../models/Conductor.js";
import { query } from "../config/index.js";

// Lista conductores disponibles con su promedio de calificaciones
export const obtenerConductoresDisponibles = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.id,
              u.nombre,
              c.latitud,
              c.longitud,
              ROUND(AVG(cal.puntuacion)::NUMERIC, 1) AS promedio_calificaciones,
              COUNT(cal.id)                           AS total_calificaciones
       FROM conductores c
       JOIN  usuarios     u   ON u.id  = c.usuario_id
       LEFT JOIN calificaciones cal ON cal.calificado_id = c.usuario_id
       WHERE c.disponible = TRUE
       GROUP BY c.id, u.nombre, c.latitud, c.longitud
       ORDER BY c.activo_en DESC NULLS LAST`
    );
    res.json({ conductores: rows });
  } catch (err) {
    next(err);
  }
};

// Retorna el perfil público de un conductor por su id
export const verPerfilConductor = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ mensaje: "id inválido" });
    }

    const conductor = await ConductorModel.buscarPorId(id);
    if (!conductor) {
      return res.status(404).json({ mensaje: "Conductor no encontrado" });
    }

    const { rows } = await query(
      `SELECT ROUND(AVG(puntuacion)::NUMERIC, 1) AS promedio_calificaciones,
              COUNT(*)                            AS total_calificaciones
       FROM calificaciones
       WHERE calificado_id = (SELECT usuario_id FROM conductores WHERE id = $1)`,
      [id]
    );

    // Excluye email del perfil público
    const { email, ...perfilPublico } = conductor;
    res.json({ conductor: { ...perfilPublico, ...rows[0] } });
  } catch (err) {
    next(err);
  }
};
