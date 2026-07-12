import { Router } from 'express';
import { pool } from '../db.js';
import { ah } from '../lib/asyncHandler.js';

export const flightsRouter = Router();

const AVAILABILITY_JOIN = `
  LEFT JOIN (
    SELECT
      flight_id,
      COALESCE(SUM(seat_count) FILTER (WHERE booking_class = 'economy'), 0) AS economy_booked,
      COALESCE(SUM(seat_count) FILTER (WHERE booking_class = 'business'), 0) AS business_booked
    FROM bookings
    WHERE status = 'booked'
    GROUP BY flight_id
  ) b ON b.flight_id = f.id
`;

function toFlightDTO(row) {
  return {
    id: row.id,
    flightNumber: row.flight_number,
    airline: row.airline,
    origin: row.origin,
    destination: row.destination,
    departureTime: row.departure_time,
    arrivalTime: row.arrival_time,
    aircraft: row.aircraft,
    economyPrice: Number(row.economy_price),
    businessPrice: Number(row.business_price),
    economyAvailable: Math.max(0, row.economy_capacity - Number(row.economy_booked || 0)),
    businessAvailable: Math.max(0, row.business_capacity - Number(row.business_booked || 0)),
  };
}

flightsRouter.get('/', ah(async (req, res) => {
  const { origin, destination, date } = req.query;
  if (!origin || !destination || !date) {
    return res.status(400).json({ error: 'origin, destination and date are required' });
  }
  if (origin === destination) {
    return res.status(400).json({ error: 'Origin and destination must differ' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  }

  const { rows } = await pool.query(
    `SELECT f.*, b.economy_booked, b.business_booked
     FROM flights f
     ${AVAILABILITY_JOIN}
     WHERE f.origin = $1 AND f.destination = $2 AND f.departure_time::date = $3::date
     ORDER BY f.departure_time ASC`,
    [origin, destination, date]
  );

  res.json(rows.map(toFlightDTO));
}));

flightsRouter.get('/:id', ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT f.*, b.economy_booked, b.business_booked
     FROM flights f
     ${AVAILABILITY_JOIN}
     WHERE f.id = $1`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Flight not found' });
  res.json(toFlightDTO(rows[0]));
}));
