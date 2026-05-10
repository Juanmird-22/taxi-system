import { query } from "../config/index.js";

// ── helpers ───────────────────────────────────────────────────────────────────

// Busca un viaje por id con datos de pasajero y conductor para mostrar en respuestas
const queryViajeCompleto = (whereClause, params) =>
  query(
    `SELECT v.*,
            up.nombre                         AS nombre_pasajero,
            uc.nombre                         AS nombre_conductor
     FROM   viajes v
     JOIN   usuarios  up ON up.id  = v.pasajero_id
     LEFT JOIN conductores c  ON c.id   = v.conductor_id
     LEFT JOIN usuarios    uc ON uc.id  = c.usuario_id
     WHERE  ${whereClause}`,
    params
  );

// ── controllers ───────────────────────────────────────────────────────────────

// POST /api/viajes — pasajero solicita viaje a un conductor específico
export const solicitarViaje = async (req, res, next) => {
  try {
    const { conductor_id, origen_lat, origen_lng, destino_lat, destino_lng } = req.body;

    if (!conductor_id || origen_lat == null || origen_lng == null ||
        destino_lat == null || destino_lng == null) {
      return res.status(400).json({
        mensaje: "conductor_id, origen_lat, origen_lng, destino_lat y destino_lng son obligatorios",
      });
    }

    // Verificar que el conductor existe y está disponible
    const { rows: conductorRows } = await query(
      "SELECT id FROM conductores WHERE id = $1 AND disponible = TRUE",
      [conductor_id]
    );
    if (!conductorRows[0]) {
      return res.status(404).json({ mensaje: "Conductor no disponible" });
    }

    const { rows } = await query(
      `INSERT INTO viajes (pasajero_id, conductor_id, origen_lat, origen_lng, destino_lat, destino_lng)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.usuario.id, conductor_id, origen_lat, origen_lng, destino_lat, destino_lng]
    );
    res.status(201).json({ viaje: rows[0] });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/viajes/:id/responder — conductor acepta o rechaza
export const responderSolicitud = async (req, res, next) => {
  try {
    const { estado } = req.body;
    const viajeId    = Number(req.params.id);

    if (!["aceptado", "rechazado"].includes(estado)) {
      return res.status(400).json({ mensaje: "estado debe ser 'aceptado' o 'rechazado'" });
    }

    // Solo el conductor asignado al viaje puede responder; el viaje debe estar en 'solicitado'
    const { rows } = await query(
      `UPDATE viajes
       SET    estado = $1
       WHERE  id           = $2
         AND  conductor_id = (SELECT id FROM conductores WHERE usuario_id = $3)
         AND  estado       = 'solicitado'
       RETURNING *`,
      [estado, viajeId, req.usuario.id]
    );

    if (!rows[0]) {
      return res.status(404).json({
        mensaje: "Viaje no encontrado, ya respondido, o no eres el conductor asignado",
      });
    }
    res.json({ viaje: rows[0] });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/viajes/:id/finalizar — conductor finaliza y registra el total
export const finalizarViaje = async (req, res, next) => {
  try {
    const viajeId = Number(req.params.id);
    const total   = req.body.total != null ? Number(req.body.total) : null;

    if (total !== null && (isNaN(total) || total < 0)) {
      return res.status(400).json({ mensaje: "total debe ser un número positivo" });
    }

    // Solo el conductor asignado puede finalizar; el viaje debe estar en 'aceptado'
    const { rows } = await query(
      `UPDATE viajes
       SET    estado = 'finalizado', total = $1
       WHERE  id           = $2
         AND  conductor_id = (SELECT id FROM conductores WHERE usuario_id = $3)
         AND  estado       = 'aceptado'
       RETURNING *`,
      [total, viajeId, req.usuario.id]
    );

    if (!rows[0]) {
      return res.status(404).json({
        mensaje: "Viaje no encontrado, no está en estado 'aceptado', o no eres el conductor asignado",
      });
    }
    res.json({ viaje: rows[0] });
  } catch (err) {
    next(err);
  }
};

// GET /api/viajes/historial — últimos 10 viajes del usuario autenticado (cualquier rol)
export const obtenerHistorial = async (req, res, next) => {
  try {
    const { rows } = await queryViajeCompleto(
      `(v.pasajero_id = $1 OR c.usuario_id = $1)
       ORDER BY v.creado_en DESC
       LIMIT 10`,
      [req.usuario.id]
    );
    res.json({ viajes: rows });
  } catch (err) {
    next(err);
  }
};
