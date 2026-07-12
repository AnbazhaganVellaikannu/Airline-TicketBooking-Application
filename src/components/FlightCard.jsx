import { useNavigate } from 'react-router-dom';
import { airportLabel } from '../lib/airports.js';
import { formatDuration, formatMoney, formatTime } from '../lib/date.js';

function ClassOption({ flightId, label, price, available, passengers }) {
  const navigate = useNavigate();
  const soldOut = available <= 0;
  const insufficient = !soldOut && available < passengers;
  const disabled = soldOut || insufficient;

  return (
    <button
      className="btn btn-secondary"
      disabled={disabled}
      onClick={() => navigate(`/book/${flightId}?class=${label.toLowerCase()}&passengers=${passengers}`)}
      style={{ minWidth: 130 }}
    >
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        <span className="flight-price">
          {soldOut ? 'Sold out' : insufficient ? `Only ${available} left` : formatMoney(price)}
        </span>
        <span className="flight-price-sub">
          {label}
          {!disabled && available <= 6 ? ` · ${available} left` : ''}
        </span>
      </span>
    </button>
  );
}

export default function FlightCard({ flight, passengers = 1 }) {
  return (
    <div className="flight-card">
      <div className="flight-main">
        <div className="flight-time-block">
          <div className="flight-time">{formatTime(flight.departureTime)}</div>
          <div className="flight-airport">{flight.origin}</div>
        </div>
        <div className="flight-path">
          <div>{formatDuration(flight.departureTime, flight.arrivalTime)}</div>
          <div className="flight-path-line" />
          <div>Nonstop</div>
        </div>
        <div className="flight-time-block">
          <div className="flight-time">{formatTime(flight.arrivalTime)}</div>
          <div className="flight-airport">{flight.destination}</div>
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>
            {flight.airline} · {flight.flightNumber}
          </div>
          <div className="flight-meta">{flight.aircraft}</div>
          <div className="flight-meta">
            {airportLabel(flight.origin)} → {airportLabel(flight.destination)}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <ClassOption
          flightId={flight.id}
          label="Economy"
          price={flight.economyPrice}
          available={flight.economyAvailable}
          passengers={passengers}
        />
        <ClassOption
          flightId={flight.id}
          label="Business"
          price={flight.businessPrice}
          available={flight.businessAvailable}
          passengers={passengers}
        />
      </div>
    </div>
  );
}
