// Modelo de Usuario (pasajero)
// Contiene las queries SQL para crear, buscar y actualizar usuarios
// Tabla: users (id, name, email, password_hash, phone, created_at)

import { pool } from "../config/index.js";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

export const UserModel = {
  async create({ name, email, password, phone }) {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, phone)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, phone, created_at`,
      [name, email, passwordHash, phone]
    );
    return rows[0];
  },

  async findByEmail(email) {
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await pool.query(
      "SELECT id, name, email, phone, created_at FROM users WHERE id = $1",
      [id]
    );
    return rows[0] || null;
  },

  async verifyPassword(plainText, hash) {
    return bcrypt.compare(plainText, hash);
  },
};
