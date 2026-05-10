// Modelo de Viaje
// Tabla: trips (id, passenger_id, driver_id, origin_lat, origin_lng,
//               dest_lat, dest_lng, status, fare, started_at, ended_at, created_at)
// status: 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled'

import { pool } from "../config/index.js";

export const TripModel = {
  async create({ passengerId, originLat, originLng, destLat, destLng }) {
    const { rows } = await pool.query(
      `INSERT INTO trips (passenger_id, origin_lat, origin_lng, dest_lat, dest_lng, status)
       VALUES ($1, $2, $3, $4, $5, 'requested')
       RETURNING *`,
      [passengerId, originLat, originLng, destLat, destLng]
    );
    return rows[0];
  },

  async accept({ tripId, driverId }) {
    const { rows } = await pool.query(
      `UPDATE trips SET driver_id = $1, status = 'accepted', started_at = NOW()
       WHERE id = $2 AND status = 'requested'
       RETURNING *`,
      [driverId, tripId]
    );
    return rows[0] || null;
  },

  async complete({ tripId, fare }) {
    const { rows } = await pool.query(
      `UPDATE trips SET status = 'completed', fare = $1, ended_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [fare, tripId]
    );
    return rows[0] || null;
  },

  async cancel(tripId) {
    const { rows } = await pool.query(
      "UPDATE trips SET status = 'cancelled' WHERE id = $1 RETURNING *",
      [tripId]
    );
    return rows[0] || null;
  },

  async findById(tripId) {
    const { rows } = await pool.query("SELECT * FROM trips WHERE id = $1", [tripId]);
    return rows[0] || null;
  },

  async historyByPassenger(passengerId) {
    const { rows } = await pool.query(
      "SELECT * FROM trips WHERE passenger_id = $1 ORDER BY created_at DESC",
      [passengerId]
    );
    return rows;
  },
};
