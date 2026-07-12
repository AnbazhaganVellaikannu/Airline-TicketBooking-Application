import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { airportLabel } from '../lib/airports.js';
import { formatDateLong, formatMoney, formatTime } from '../lib/date.js';
import { cancelBooking, getMyBookings } from '../lib/api.js';
import { useAsync } from '../lib/useAsync.js';

export default function MyBookings() {
  const { loading, data, error } = useAsync(getMyBookings, []);
  const [bookings, setBookings] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (data) setBookings(data);
  }, [data]);

  async function handleCancel(id) {
    if (!window.confirm('Cancel this booking? This cannot be undone.')) return;
    setCancellingId(id);
    setActionError('');
    try {
      await cancelBooking(id);
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title">My bookings</h1>

        {loading && <div className="spinner-wrap">Loading bookings…</div>}
        {error && <div className="alert alert-error">{error.message}</div>}
        {actionError && <div className="alert alert-error">{actionError}</div>}

        {!loading && !error && bookings?.length === 0 && (
          <div className="empty-state card">
            <p>You haven't booked any flights yet.</p>
            <Link to="/" className="btn btn-primary mt-16">
              Search flights
            </Link>
          </div>
        )}

        {!loading && !error && bookings?.length > 0 && (
          <div className="booking-list">
            {bookings.map((b) => (
              <div className="booking-item" key={b.id}>
                <div className="booking-item-head">
                  <div>
                    <strong>
                      {b.flight.airline} {b.flight.flightNumber}
                    </strong>{' '}
                    <span className="text-muted">· {b.reference}</span>
                  </div>
                  <span className={`badge ${b.status === 'booked' ? 'badge-booked' : 'badge-cancelled'}`}>
                    {b.status}
                  </span>
                </div>
                <div className="text-muted">
                  {airportLabel(b.flight.origin)} → {airportLabel(b.flight.destination)} ·{' '}
                  {formatDateLong(b.flight.departureTime)}, {formatTime(b.flight.departureTime)}
                </div>
                <div className="text-muted">
                  {b.seatCount} passenger{b.seatCount > 1 ? 's' : ''} · {b.bookingClass} ·{' '}
                  {formatMoney(b.totalPrice)}
                </div>

                <div className="mt-16" style={{ display: 'flex', gap: 10 }}>
                  <Link to={`/confirmation/${b.id}`} className="btn btn-secondary">
                    View receipt
                  </Link>
                  {b.status === 'booked' && (
                    <button
                      className="btn btn-danger"
                      disabled={cancellingId === b.id}
                      onClick={() => handleCancel(b.id)}
                    >
                      {cancellingId === b.id ? 'Cancelling…' : 'Cancel booking'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
