import { Link, useParams } from 'react-router-dom';
import { airportLabel } from '../lib/airports.js';
import { formatDateLong, formatDuration, formatMoney, formatTime } from '../lib/date.js';
import { getBooking } from '../lib/api.js';
import { useAsync } from '../lib/useAsync.js';

export default function Confirmation() {
  const { bookingId } = useParams();
  const { loading, data: booking, error } = useAsync(() => getBooking(bookingId), [bookingId]);

  if (loading) return <div className="spinner-wrap">Loading booking…</div>;

  if (error) {
    return (
      <div className="page">
        <div className="container">
          <div className="alert alert-error">{error.message}</div>
        </div>
      </div>
    );
  }

  const { flight } = booking;

  return (
    <div className="page">
      <div className="container center-narrow">
        <div className="card">
          <div className="receipt-header">
            {booking.status === 'booked' ? (
              <>
                <div style={{ fontSize: '2rem' }}>✅</div>
                <h1 className="page-title">Booking confirmed</h1>
              </>
            ) : (
              <>
                <div style={{ fontSize: '2rem' }}>✖</div>
                <h1 className="page-title">Booking cancelled</h1>
              </>
            )}
            <div className="reference-code">{booking.reference}</div>
          </div>

          <div className="summary-row">
            <span>Flight</span>
            <span>
              {flight.airline} {flight.flightNumber}
            </span>
          </div>
          <div className="summary-row">
            <span>Route</span>
            <span>
              {airportLabel(flight.origin)} → {airportLabel(flight.destination)}
            </span>
          </div>
          <div className="summary-row">
            <span>Departure</span>
            <span>
              {formatDateLong(flight.departureTime)}, {formatTime(flight.departureTime)}
            </span>
          </div>
          <div className="summary-row">
            <span>Arrival</span>
            <span>{formatTime(flight.arrivalTime)}</span>
          </div>
          <div className="summary-row">
            <span>Duration</span>
            <span>{formatDuration(flight.departureTime, flight.arrivalTime)}</span>
          </div>
          <div className="summary-row">
            <span>Class</span>
            <span style={{ textTransform: 'capitalize' }}>{booking.bookingClass}</span>
          </div>
          <div className="summary-row">
            <span>Passengers</span>
            <span>{booking.passengers.map((p) => p.name).join(', ')}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total paid</span>
            <span>{formatMoney(booking.totalPrice)}</span>
          </div>

          <div className="mt-24" style={{ display: 'flex', gap: 10 }}>
            <Link to="/my-bookings" className="btn btn-secondary btn-block">
              View my bookings
            </Link>
            <Link to="/" className="btn btn-primary btn-block">
              Book another flight
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
