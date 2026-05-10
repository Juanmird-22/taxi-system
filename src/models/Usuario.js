import { query } from "../config/index.js";

export const UsuarioModel = {
  // Recibe el password ya hasheado; el hashing es responsabilidad del controller
  async crear(nombre, email, passwordHash, telefono, rol) {
    const { rows } = await query(
      `INSERT INTO usuarios (nombre, email, password_hash, telefono, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nombre, email, telefono, rol, creado_en`,
      [nombre, email, passwordHash, telefono, rol]
    );
    return rows[0];
  },

  async buscarPorEmail(email) {
    const { rows } = await query(
      "SELECT * FROM usuarios WHERE email = $1",
      [email]
    );
    return rows[0] ?? null;
  },

  async buscarPorId(id) {
    const { rows } = await query(
      "SELECT id, nombre, email, telefono, rol, creado_en FROM usuarios WHERE id = $1",
      [id]
    );
    return rows[0] ?? null;
  },
};
