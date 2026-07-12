import { pool } from './db.js';

const DAYS_AHEAD = 30;

// One row per route+time-of-day. Duration is minutes; prices are per-seat base fares.
const ROUTES = [
  { code: 'AA1', airline: 'American Airlines', origin: 'JFK', destination: 'LAX', duration: 370, times: ['07:00', '18:30'], econ: 220, biz: 780 },
  { code: 'AA2', airline: 'American Airlines', origin: 'LAX', destination: 'JFK', duration: 330, times: ['08:15', '21:00'], econ: 220, biz: 780 },
  { code: 'UA1', airline: 'United Airlines', origin: 'ORD', destination: 'SFO', duration: 270, times: ['09:00'], econ: 180, biz: 650 },
  { code: 'UA2', airline: 'United Airlines', origin: 'SFO', destination: 'ORD', duration: 240, times: ['13:00'], econ: 180, biz: 650 },
  { code: 'DL1', airline: 'Delta Air Lines', origin: 'ATL', destination: 'MIA', duration: 120, times: ['10:00', '19:00'], econ: 120, biz: 420 },
  { code: 'DL2', airline: 'Delta Air Lines', origin: 'MIA', destination: 'ATL', duration: 115, times: ['08:00', '20:15'], econ: 120, biz: 420 },
  { code: 'BA1', airline: 'British Airways', origin: 'JFK', destination: 'LHR', duration: 425, times: ['21:30'], econ: 540, biz: 2200 },
  { code: 'BA2', airline: 'British Airways', origin: 'LHR', destination: 'JFK', duration: 545, times: ['11:00'], econ: 540, biz: 2200 },
  { code: 'EK1', airline: 'Emirates', origin: 'DXB', destination: 'JFK', duration: 820, times: ['03:15'], econ: 780, biz: 3400 },
  { code: 'EK2', airline: 'Emirates', origin: 'JFK', destination: 'DXB', duration: 780, times: ['22:45'], econ: 780, biz: 3400 },
  { code: 'SQ1', airline: 'Singapore Airlines', origin: 'DEL', destination: 'SIN', duration: 350, times: ['02:10'], econ: 340, biz: 1350 },
  { code: 'SQ2', airline: 'Singapore Airlines', origin: 'SIN', destination: 'DEL', duration: 340, times: ['09:40'], econ: 340, biz: 1350 },
  { code: 'JL1', airline: 'Japan Airlines', origin: 'SYD', destination: 'HND', duration: 585, times: ['12:00'], econ: 620, biz: 2600 },
  { code: 'JL2', airline: 'Japan Airlines', origin: 'HND', destination: 'SYD', duration: 570, times: ['20:00'], econ: 620, biz: 2600 },
];

const AIRCRAFT = ['Boeing 777-300ER', 'Airbus A350-900', 'Boeing 787-9', 'Airbus A320neo', 'Boeing 737 MAX 8'];

function pickAircraft(seed) {
  return AIRCRAFT[seed % AIRCRAFT.length];
}

function todayLocal() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function buildFlights() {
  const flights = [];
  const start = todayLocal();

  for (let dayOffset = 0; dayOffset < DAYS_AHEAD; dayOffset++) {
    const date = new Date(start);
    date.setDate(date.getDate() + dayOffset);
    const dateStr = date.toISOString().slice(0, 10);

    for (const route of ROUTES) {
      route.times.forEach((time, timeIndex) => {
        const [h, m] = time.split(':').map(Number);
        const departure = new Date(date);
        departure.setHours(h, m, 0, 0);
        const arrival = new Date(departure.getTime() + route.duration * 60000);

        const flightNumber = `${route.code.slice(0, 2)}${100 + timeIndex * 10 + (route.code.charCodeAt(2) % 10)}`;
        const id = `${route.code}-${dateStr}-${timeIndex}`;

        flights.push({
          id,
          flightNumber,
          airline: route.airline,
          origin: route.origin,
          destination: route.destination,
          departure,
          arrival,
          aircraft: pickAircraft(dayOffset + timeIndex),
          economyPrice: route.econ,
          businessPrice: route.biz,
          economyCapacity: 120,
          businessCapacity: 16,
        });
      });
    }
  }

  return flights;
}

const COLUMNS_PER_ROW = 12;
const CHUNK_SIZE = 200; // rows per multi-row INSERT, well under Postgres' 65535 param limit

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function seedIfEmpty() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM flights');
  if (rows[0].count > 0) return;

  const flights = buildFlights();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const batch of chunk(flights, CHUNK_SIZE)) {
      const values = [];
      const placeholders = batch
        .map((f, i) => {
          const base = i * COLUMNS_PER_ROW;
          values.push(
            f.id,
            f.flightNumber,
            f.airline,
            f.origin,
            f.destination,
            f.departure,
            f.arrival,
            f.aircraft,
            f.economyPrice,
            f.businessPrice,
            f.economyCapacity,
            f.businessCapacity
          );
          const params = Array.from({ length: COLUMNS_PER_ROW }, (_, j) => `$${base + j + 1}`);
          return `(${params.join(',')})`;
        })
        .join(',');

      await client.query(
        `INSERT INTO flights
           (id, flight_number, airline, origin, destination, departure_time, arrival_time,
            aircraft, economy_price, business_price, economy_capacity, business_capacity)
         VALUES ${placeholders}
         ON CONFLICT (id) DO NOTHING`,
        values
      );
    }
    await client.query('COMMIT');
    console.log(`Seeded ${flights.length} flights.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
