import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { requireAuth } from '../auth.js';
import { ah } from '../lib/asyncHandler.js';

export const bookingsRouter = Router();

const BOOKING_SELECT = `
  SELECT
    bk.id, bk.reference, bk.booking_class, bk.seat_count, bk.passengers,
    bk.contact_email, bk.contact_phone, bk.total_price, bk.status, bk.created_at,
    f.id AS flight_id, f.flight_number, f.airline, f.origin, f.destination,
    f.departure_time, f.arrival_time, f.aircraft
  FROM bookings bk
  JOIN flights f ON f.id = bk.flight_id
`;

function toBookingDTO(row) {
  return {
    id: row.id,
    reference: row.reference,
    bookingClass: row.booking_class,
    seatCount: row.seat_count,
    passengers: row.passengers,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    totalPrice: Number(row.total_price),
    status: row.status,
    createdAt: row.created_at,
    flight: {
      id: row.flight_id,
      flightNumber: row.flight_number,
      airline: row.airline,
      origin: row.origin,
      destination: row.destination,
      departureTime: row.departure_time,
      arrivalTime: row.arrival_time,
      aircraft: row.aircraft,
    },
  };
}

function generateReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let ref = '';
  for (let i = 0; i < 6; i++) {
    ref += chars[crypto.randomInt(chars.length)];
  }
  return ref;
}

function validatePassengers(passengers) {
  if (!Array.isArray(passengers) || passengers.length === 0) return false;
  if (passengers.length > 9) return false;
  return passengers.every((p) => typeof p?.name === 'string' && p.name.trim().length > 0);
}

bookingsRouter.post('/', requireAuth, ah(async (req, res) => {
  const { flightId, bookingClass, passengers, contactEmail, contactPhone } = req.body || {};

  if (!flightId || !['economy', 'business'].includes(bookingClass)) {
    return res.status(400).json({ error: 'flightId and a valid bookingClass are required' });
  }
  if (!validatePassengers(passengers)) {
    return res.status(400).json({ error: 'At least one passenger with a name is required' });
  }
  if (!contactEmail || !contactPhone) {
    return res.status(400).json({ error: 'Contact email and phone are required' });
  }

  const seatCount = passengers.length;
  const capacityColumn = bookingClass === 'economy' ? 'economy_capacity' : 'business_capacity';
  const priceColumn = bookingClass === 'economy' ? 'economy_price' : 'business_price';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: flightRows } = await client.query(
      `SELECT ${capacityColumn} AS capacity, ${priceColumn} AS price, departure_time
       FROM flights WHERE id = $1 FOR UPDATE`,
      [flightId]
    );
    if (flightRows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Unknown flight' });
    }
    const { capacity, price, departure_time: departureTime } = flightRows[0];

    if (new Date(departureTime).getTime() <= Date.now()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'This flight has already departed' });
    }

    const { rows: bookedRows } = await client.query(
      `SELECT COALESCE(SUM(seat_count), 0)::int AS booked
       FROM bookings WHERE flight_id = $1 AND booking_class = $2 AND status = 'booked'`,
      [flightId, bookingClass]
    );
    const alreadyBooked = bookedRows[0].booked;

    if (alreadyBooked + seatCount > capacity) {
      await client.query('ROLLBACK');
      const remaining = Math.max(0, capacity - alreadyBooked);
      return res.status(409).json({
        error: `Only ${remaining} ${bookingClass} seat(s) left on this flight. Please adjust your passenger count.`,
      });
    }

    const id = crypto.randomUUID();
    const totalPrice = Number(price) * seatCount;
    let reference = generateReference();

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await client.query(
          `INSERT INTO bookings
             (id, reference, flight_id, user_id, booking_class, seat_count, passengers,
              contact_email, contact_phone, total_price)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            id,
            reference,
            flightId,
            req.user.id,
            bookingClass,
            seatCount,
            JSON.stringify(passengers),
            contactEmail,
            contactPhone,
            totalPrice,
          ]
        );
        break;
      } catch (err) {
        if (err.code === '23505' && attempt < 4) {
          reference = generateReference();
          continue;
        }
        throw err;
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ id, reference });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}));

bookingsRouter.get('/', requireAuth, ah(async (req, res) => {
  const { rows } = await pool.query(
    `${BOOKING_SELECT} WHERE bk.user_id = $1 ORDER BY bk.created_at DESC`,
    [req.user.id]
  );
  res.json(rows.map(toBookingDTO));
}));

bookingsRouter.get('/:id', ah(async (req, res) => {
  const { rows } = await pool.query(`${BOOKING_SELECT} WHERE bk.id = $1`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Booking not found' });
  res.json(toBookingDTO(rows[0]));
}));

bookingsRouter.post('/:id/cancel', requireAuth, ah(async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE bookings SET status = 'cancelled'
     WHERE id = $1 AND user_id = $2 AND status = 'booked'
     RETURNING id`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Booking not found or already cancelled' });
  }
  res.json({ ok: true });
}));
