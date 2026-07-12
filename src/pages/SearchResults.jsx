import { Link, useSearchParams } from 'react-router-dom';
import FlightCard from '../components/FlightCard.jsx';
import { airportLabel } from '../lib/airports.js';
import { formatDateLong } from '../lib/date.js';
import { searchFlights } from '../lib/api.js';
import { useAsync } from '../lib/useAsync.js';

export default function SearchResults() {
  const [params] = useSearchParams();
  const origin = params.get('origin');
  const destination = params.get('destination');
  const date = params.get('date');
  const passengers = Number(params.get('passengers') || 1);

  const { loading, data: flights, error } = useAsync(
    () => searchFlights({ origin, destination, date }),
    [origin, destination, date]
  );

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title">
          {airportLabel(origin)} → {airportLabel(destination)}
        </h1>
        <p className="page-subtitle">
          {formatDateLong(date)} · {passengers} passenger{passengers > 1 ? 's' : ''} ·{' '}
          <Link to="/">Edit search</Link>
        </p>

        {loading && <div className="spinner-wrap">Searching flights…</div>}

        {error && <div className="alert alert-error">{error.message}</div>}

        {!loading && !error && flights?.length === 0 && (
          <div className="empty-state card">
            <p>No flights found for this route and date.</p>
            <Link to="/" className="btn btn-secondary mt-16">
              Try another search
            </Link>
          </div>
        )}

        {!loading && !error && flights?.length > 0 && (
          <div className="flight-list">
            {flights.map((f) => (
              <FlightCard key={f.id} flight={f} passengers={passengers} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
