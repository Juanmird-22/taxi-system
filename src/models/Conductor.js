import { query } from "../config/index.js";

export const ConductorModel = {
  async crear(usuarioId, licencia) {
    const { rows } = await query(
      `INSERT INTO conductores (usuario_id, licencia)
       VALUES ($1, $2)
       RETURNING id, usuario_id, licencia, disponible, latitud, longitud`,
      [usuarioId, licencia]
    );
    return rows[0];
  },

  async actualizarUbicacion(id, latitud, longitud) {
    const { rows } = await query(
      `UPDATE conductores
       SET latitud = $1, longitud = $2, activo_en = NOW()
       WHERE id = $3
       RETURNING id, latitud, longitud, activo_en`,
      [latitud, longitud, id]
    );
    return rows[0] ?? null;
  },

  async obtenerDisponibles() {
    const { rows } = await query(
      `SELECT c.id, c.latitud, c.longitud, c.licencia, c.activo_en,
              u.nombre, u.telefono
       FROM conductores c
       JOIN usuarios u ON u.id = c.usuario_id
       WHERE c.disponible = TRUE
       ORDER BY c.activo_en DESC`
    );
    return rows;
  },

  async buscarPorUsuarioId(usuarioId) {
    const { rows } = await query(
      `SELECT c.id, c.licencia, c.foto_url, c.disponible,
              c.latitud, c.longitud, c.activo_en,
              u.nombre, u.telefono
       FROM conductores c
       JOIN usuarios u ON u.id = c.usuario_id
       WHERE c.usuario_id = $1`,
      [usuarioId]
    );
    return rows[0] ?? null;
  },

  async buscarPorId(id) {
    const { rows } = await query(
      `SELECT c.id, c.licencia, c.foto_url, c.disponible,
              c.latitud, c.longitud, c.activo_en,
              u.nombre, u.email, u.telefono
       FROM conductores c
       JOIN usuarios u ON u.id = c.usuario_id
       WHERE c.id = $1`,
      [id]
    );
    return rows[0] ?? null;
  },
};
