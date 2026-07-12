import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AIRPORTS } from '../lib/airports.js';
import { todayISODate } from '../lib/date.js';

export default function Home() {
  const navigate = useNavigate();
  const [origin, setOrigin] = useState('JFK');
  const [destination, setDestination] = useState('LAX');
  const [date, setDate] = useState(todayISODate());
  const [passengers, setPassengers] = useState(1);
  const [error, setError] = useState('');

  function swap() {
    setOrigin(destination);
    setDestination(origin);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (origin === destination) {
      setError('Origin and destination must be different airports.');
      return;
    }
    setError('');
    const params = new URLSearchParams({ origin, destination, date, passengers: String(passengers) });
    navigate(`/search?${params.toString()}`);
  }

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title">Search flights</h1>
        <p className="page-subtitle">Find and book flights across our route network.</p>

        <form className="card search-card" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-row">
            <div className="field">
              <label htmlFor="origin">From</label>
              <select id="origin" value={origin} onChange={(e) => setOrigin(e.target.value)}>
                {AIRPORTS.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.city} ({a.code})
                  </option>
                ))}
              </select>
            </div>

            <button type="button" className="btn btn-secondary swap-btn" onClick={swap} aria-label="Swap origin and destination">
              ⇄ Swap
            </button>

            <div className="field">
              <label htmlFor="destination">To</label>
              <select id="destination" value={destination} onChange={(e) => setDestination(e.target.value)}>
                {AIRPORTS.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.city} ({a.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="date">Departure date</label>
              <input
                id="date"
                type="date"
                min={todayISODate()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="passengers">Passengers</label>
              <select id="passengers" value={passengers} onChange={(e) => setPassengers(Number(e.target.value))}>
                {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} passenger{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary mt-16">
            Search flights
          </button>
        </form>
      </div>
    </div>
  );
}
