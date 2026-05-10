import { query } from "../config/index.js";

// POST /api/calificaciones — califica a la contraparte de un viaje finalizado
export const calificar = async (req, res, next) => {
  try {
    const { viaje_id, calificado_id, puntuacion, comentario } = req.body;

    if (!viaje_id || !calificado_id || puntuacion == null) {
      return res.status(400).json({ mensaje: "viaje_id, calificado_id y puntuacion son obligatorios" });
    }

    const pts = Number(puntuacion);
    if (!Number.isInteger(pts) || pts < 1 || pts > 5) {
      return res.status(400).json({ mensaje: "puntuacion debe ser un entero entre 1 y 5" });
    }

    // Verificar que el viaje existe, está finalizado y el calificador participó en él
    const { rows: viajeRows } = await query(
      `SELECT id FROM viajes
       WHERE  id     = $1
         AND  estado = 'finalizado'
         AND  (
           pasajero_id  = $2
           OR conductor_id = (SELECT id FROM conductores WHERE usuario_id = $2)
         )`,
      [viaje_id, req.usuario.id]
    );
    if (!viajeRows[0]) {
      return res.status(403).json({
        mensaje: "Solo puedes calificar viajes finalizados en los que participaste",
      });
    }

    // El UNIQUE (viaje_id, calificador_id) en la tabla maneja duplicados;
    // capturamos el error de PG para devolver un mensaje claro
    try {
      const { rows } = await query(
        `INSERT INTO calificaciones (viaje_id, calificador_id, calificado_id, puntuacion, comentario)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [viaje_id, req.usuario.id, calificado_id, pts, comentario ?? null]
      );
      res.status(201).json({ calificacion: rows[0] });
    } catch (dbErr) {
      if (dbErr.code === "23505") {
        return res.status(409).json({ mensaje: "Ya calificaste este viaje" });
      }
      throw dbErr;
    }
  } catch (err) {
    next(err);
  }
};

// GET /api/calificaciones/conductor/:conductorId — calificaciones recibidas con promedio
export const obtenerCalificaciones = async (req, res, next) => {
  try {
    const conductorId = Number(req.params.conductorId);
    if (!Number.isInteger(conductorId) || conductorId < 1) {
      return res.status(400).json({ mensaje: "conductorId inválido" });
    }

    // Obtener el usuario_id del conductor para consultar calificaciones
    const { rows: cRows } = await query(
      "SELECT usuario_id FROM conductores WHERE id = $1",
      [conductorId]
    );
    if (!cRows[0]) {
      return res.status(404).json({ mensaje: "Conductor no encontrado" });
    }
    const usuarioId = cRows[0].usuario_id;

    const [{ rows: calRows }, { rows: statsRows }] = await Promise.all([
      query(
        `SELECT cal.id, cal.puntuacion, cal.comentario, cal.creado_en,
                u.nombre AS calificador_nombre
         FROM   calificaciones cal
         JOIN   usuarios u ON u.id = cal.calificador_id
         WHERE  cal.calificado_id = $1
         ORDER  BY cal.creado_en DESC`,
        [usuarioId]
      ),
      query(
        `SELECT ROUND(AVG(puntuacion)::NUMERIC, 1) AS promedio,
                COUNT(*)                            AS total
         FROM   calificaciones
         WHERE  calificado_id = $1`,
        [usuarioId]
      ),
    ]);

    res.json({
      promedio:        statsRows[0].promedio,
      total:           Number(statsRows[0].total),
      calificaciones:  calRows,
    });
  } catch (err) {
    next(err);
  }
};
