import { getMigrations } from 'better-auth/db/migration';
import { auth } from './auth.js';
import { pool } from './db.js';

export async function ensureSchema() {
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS flights (
      id                TEXT PRIMARY KEY,
      flight_number     TEXT NOT NULL,
      airline           TEXT NOT NULL,
      origin             TEXT NOT NULL,
      destination        TEXT NOT NULL,
      departure_time     TIMESTAMPTZ NOT NULL,
      arrival_time       TIMESTAMPTZ NOT NULL,
      aircraft           TEXT NOT NULL,
      economy_price      NUMERIC(10, 2) NOT NULL,
      business_price     NUMERIC(10, 2) NOT NULL,
      economy_capacity   INTEGER NOT NULL,
      business_capacity  INTEGER NOT NULL
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_flights_route_date
      ON flights (origin, destination, departure_time);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id               TEXT PRIMARY KEY,
      reference        TEXT NOT NULL UNIQUE,
      flight_id        TEXT NOT NULL REFERENCES flights(id),
      user_id          TEXT NOT NULL REFERENCES "user"(id),
      booking_class    TEXT NOT NULL CHECK (booking_class IN ('economy', 'business')),
      seat_count       INTEGER NOT NULL CHECK (seat_count > 0),
      passengers       JSONB NOT NULL,
      contact_email    TEXT NOT NULL,
      contact_phone    TEXT NOT NULL,
      total_price      NUMERIC(10, 2) NOT NULL,
      status           TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled')),
      created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id);
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_bookings_flight ON bookings (flight_id, booking_class, status);
  `);
}
