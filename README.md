# BookMyFlight

A full-stack airline booking app: search flights, pick economy/business seats, enter passenger details, check out, and manage bookings.

**Stack:** React + Vite (frontend), Express (backend, single server serves both API and SPA), PostgreSQL, Better Auth (email/password).

## Local development

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` (any Postgres instance) and `BETTER_AUTH_SECRET` (a long random string).
2. `npm install`
3. `npm run dev` — starts Express with Vite in middleware mode on `http://localhost:3000`. Schema and a 30-day seed of flights are created automatically on first boot.

## Production build

- `npm run build` — builds the React app to `dist/`.
- `npm start` — runs the server in production mode, serving the built SPA and the API from one process.

## Deploying to Render

This repo includes a `render.yaml` Blueprint. In the Render dashboard, create a new Blueprint from this repo, then set the `DATABASE_URL` environment variable on the web service to your Postgres connection string (Neon, Render Postgres, etc.) — `BETTER_AUTH_SECRET` is generated automatically.

## Data model

- `flights` — seeded route network (JFK/LAX/ORD/SFO/ATL/MIA/LHR/DXB/DEL/SIN/SYD/HND) with economy/business pricing and capacity.
- `bookings` — one row per booking; a passenger count (not individual seat numbers) is reserved per booking. Booking writes are guarded by a row-locked capacity check (`SELECT ... FOR UPDATE` on the flight, then a capacity check before insert) so concurrent bookings can never oversell a flight.
