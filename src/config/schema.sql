-- ============================================================
-- Schema del sistema de taxis
-- Ejecutar: psql -U taxiuser -d taxidb -f schema.sql
-- ============================================================

-- Extensión para UUIDs (opcional, usamos SERIAL por simplicidad)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ────────────────────────────────────────────────────────────
-- Usuarios (pasajeros y conductores comparten esta tabla)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usuarios (
  id            SERIAL PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  telefono      VARCHAR(20),
  rol           VARCHAR(10)  NOT NULL CHECK (rol IN ('pasajero', 'conductor')),
  creado_en     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios (email);

-- ────────────────────────────────────────────────────────────
-- Conductores (perfil extendido, uno por usuario con rol conductor)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conductores (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER      NOT NULL UNIQUE REFERENCES usuarios (id) ON DELETE CASCADE,
  licencia    VARCHAR(50)  NOT NULL UNIQUE,
  foto_url    TEXT,
  disponible  BOOLEAN      NOT NULL DEFAULT FALSE,
  latitud     NUMERIC(9,6),
  longitud    NUMERIC(9,6),
  activo_en   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_conductores_disponible ON conductores (disponible);

-- ────────────────────────────────────────────────────────────
-- Formas de pago aceptadas por cada conductor
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS formas_pago (
  id           SERIAL PRIMARY KEY,
  conductor_id INTEGER     NOT NULL REFERENCES conductores (id) ON DELETE CASCADE,
  tipo         VARCHAR(15) NOT NULL CHECK (tipo IN ('efectivo', 'tarjeta', 'transferencia')),
  descripcion  TEXT,
  activo       BOOLEAN     NOT NULL DEFAULT TRUE
);

-- ────────────────────────────────────────────────────────────
-- Viajes
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS viajes (
  id           SERIAL PRIMARY KEY,
  pasajero_id  INTEGER      NOT NULL REFERENCES usuarios    (id),
  conductor_id INTEGER               REFERENCES conductores (id),
  origen_lat   NUMERIC(9,6) NOT NULL,
  origen_lng   NUMERIC(9,6) NOT NULL,
  destino_lat  NUMERIC(9,6) NOT NULL,
  destino_lng  NUMERIC(9,6) NOT NULL,
  estado       VARCHAR(12)  NOT NULL DEFAULT 'solicitado'
                 CHECK (estado IN ('solicitado', 'aceptado', 'rechazado', 'en_curso', 'finalizado', 'cancelado')),
  total        NUMERIC(10,2),
  creado_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_viajes_pasajero  ON viajes (pasajero_id);
CREATE INDEX IF NOT EXISTS idx_viajes_conductor ON viajes (conductor_id);
CREATE INDEX IF NOT EXISTS idx_viajes_estado    ON viajes (estado);

-- ────────────────────────────────────────────────────────────
-- Calificaciones (pasajero califica al conductor y viceversa)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS calificaciones (
  id             SERIAL PRIMARY KEY,
  viaje_id       INTEGER    NOT NULL REFERENCES viajes   (id) ON DELETE CASCADE,
  calificador_id INTEGER    NOT NULL REFERENCES usuarios (id),
  calificado_id  INTEGER    NOT NULL REFERENCES usuarios (id),
  puntuacion     SMALLINT   NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
  comentario     TEXT,
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Un usuario solo puede calificar una vez por viaje
  UNIQUE (viaje_id, calificador_id)
);
