// Modelo de Conductor (taxista)
// Tabla: drivers (id, user_id, license_plate, vehicle_model, status, lat, lng, updated_at)
// status: 'available' | 'busy' | 'offline'

import { pool } from "../config/index.js";

export const DriverModel = {
  async findAvailableNear({ lat, lng, radiusKm = 5 }) {
    // Fórmula de Haversine aproximada en SQL para encontrar conductores cercanos
    const { rows } = await pool.query(
      `SELECT d.id, u.name, d.license_plate, d.vehicle_model, d.lat, d.lng,
              (6371 * acos(
                cos(radians($1)) * cos(radians(d.lat)) *
                cos(radians(d.lng) - radians($2)) +
                sin(radians($1)) * sin(radians(d.lat))
              )) AS distance_km
       FROM drivers d
       JOIN users u ON u.id = d.user_id
       WHERE d.status = 'available'
       HAVING distance_km <= $3
       ORDER BY distance_km
       LIMIT 10`,
      [lat, lng, radiusKm]
    );
    return rows;
  },

  async updateLocation({ driverId, lat, lng }) {
    const { rows } = await pool.query(
      `UPDATE drivers SET lat = $1, lng = $2, updated_at = NOW()
       WHERE id = $3 RETURNING id, lat, lng`,
      [lat, lng, driverId]
    );
    return rows[0];
  },

  async updateStatus({ driverId, status }) {
    const { rows } = await pool.query(
      "UPDATE drivers SET status = $1 WHERE id = $2 RETURNING id, status",
      [status, driverId]
    );
    return rows[0];
  },

  async findByUserId(userId) {
    const { rows } = await pool.query(
      "SELECT * FROM drivers WHERE user_id = $1",
      [userId]
    );
    return rows[0] || null;
  },
};
