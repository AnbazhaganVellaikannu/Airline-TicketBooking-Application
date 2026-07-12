import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { airportLabel } from '../lib/airports.js';
import { formatDateLong, formatDuration, formatMoney, formatTime } from '../lib/date.js';
import { getFlight, createBooking } from '../lib/api.js';
import { useAsync } from '../lib/useAsync.js';
import { useSession } from '../lib/auth-client.js';

function emptyPassenger() {
  return { name: '', age: '', gender: 'other' };
}

export default function FlightBooking() {
  const { flightId } = useParams();
  const [params] = useSearchParams();
  const bookingClass = params.get('class') === 'business' ? 'business' : 'economy';
  const passengerCount = Math.min(9, Math.max(1, Number(params.get('passengers') || 1)));
  const navigate = useNavigate();
  const { data: session } = useSession();

  const { loading, data: flight, error: loadError } = useAsync(() => getFlight(flightId), [flightId]);

  const [step, setStep] = useState('details');
  const [passengers, setPassengers] = useState(() =>
    Array.from({ length: passengerCount }, emptyPassenger)
  );
  const [contactEmail, setContactEmail] = useState(session?.user?.email || '');
  const [contactPhone, setContactPhone] = useState('');
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const unitPrice = flight ? (bookingClass === 'economy' ? flight.economyPrice : flight.businessPrice) : 0;
  const totalPrice = useMemo(() => unitPrice * passengerCount, [unitPrice, passengerCount]);
  const available = flight
    ? bookingClass === 'economy'
      ? flight.economyAvailable
      : flight.businessAvailable
    : null;

  function updatePassenger(index, field, value) {
    setPassengers((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  }

  function handleDetailsSubmit(e) {
    e.preventDefault();
    setStep('payment');
  }

  async function handlePaySubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await createBooking({
        flightId,
        bookingClass,
        passengers: passengers.map((p) => ({ ...p, age: p.age ? Number(p.age) : undefined })),
        contactEmail,
        contactPhone,
      });
      navigate(`/confirmation/${result.id}`);
    } catch (err) {
      setSubmitError(err.message);
      setStep('details');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="spinner-wrap">Loading flight…</div>;
  if (loadError) {
    return (
      <div className="page">
        <div className="container">
          <div className="alert alert-error">{loadError.message}</div>
        </div>
      </div>
    );
  }

  if (available !== null && available < passengerCount) {
    return (
      <div className="page">
        <div className="container">
          <div className="alert alert-error">
            Not enough {bookingClass} seats left on this flight for {passengerCount} passenger(s).
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title">Complete your booking</h1>

        <div className="card mt-16">
          <div className="flex-between">
            <div>
              <strong>
                {flight.airline} · {flight.flightNumber}
              </strong>
              <div className="text-muted">{formatDateLong(flight.departureTime)}</div>
            </div>
            <div className="text-muted" style={{ textAlign: 'right' }}>
              <div>
                {formatTime(flight.departureTime)} {airportLabel(flight.origin)} → {formatTime(flight.arrivalTime)}{' '}
                {airportLabel(flight.destination)}
              </div>
              <div>{formatDuration(flight.departureTime, flight.arrivalTime)} · {bookingClass}</div>
            </div>
          </div>
        </div>

        {submitError && <div className="alert alert-error mt-16">{submitError}</div>}

        {step === 'details' && (
          <form className="card mt-16" onSubmit={handleDetailsSubmit}>
            <h3 className="mt-0">Passenger details</h3>
            {passengers.map((p, i) => (
              <div className="passenger-block" key={i}>
                <h4>Passenger {i + 1}</h4>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor={`passenger-name-${i}`}>Full name</label>
                    <input
                      id={`passenger-name-${i}`}
                      required
                      value={p.name}
                      onChange={(e) => updatePassenger(i, 'name', e.target.value)}
                      placeholder="As on ID"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`passenger-age-${i}`}>Age</label>
                    <input
                      id={`passenger-age-${i}`}
                      type="number"
                      min="0"
                      max="120"
                      value={p.age}
                      onChange={(e) => updatePassenger(i, 'age', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`passenger-gender-${i}`}>Gender</label>
                    <select
                      id={`passenger-gender-${i}`}
                      value={p.gender}
                      onChange={(e) => updatePassenger(i, 'gender', e.target.value)}
                    >
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <h3>Contact details</h3>
            <div className="form-row">
              <div className="field">
                <label htmlFor="contact-email">Email</label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="contact-phone">Phone</label>
                <input
                  id="contact-phone"
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="summary-row summary-total">
              <span>Total ({passengerCount} × {formatMoney(unitPrice)})</span>
              <span>{formatMoney(totalPrice)}</span>
            </div>

            <button type="submit" className="btn btn-primary btn-block mt-16">
              Continue to payment
            </button>
          </form>
        )}

        {step === 'payment' && (
          <form className="card mt-16" onSubmit={handlePaySubmit}>
            <h3 className="mt-0">Payment</h3>
            <p className="text-muted">This is a demo checkout — no real payment is processed.</p>
            <div className="field">
              <label htmlFor="card-name">Name on card</label>
              <input
                id="card-name"
                required
                value={card.name}
                onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="card-number">Card number</label>
              <input
                id="card-number"
                required
                inputMode="numeric"
                pattern="[0-9 ]{12,19}"
                placeholder="4242 4242 4242 4242"
                value={card.number}
                onChange={(e) => setCard((c) => ({ ...c, number: e.target.value }))}
              />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="card-expiry">Expiry (MM/YY)</label>
                <input
                  id="card-expiry"
                  required
                  pattern="\d{2}/\d{2}"
                  placeholder="12/29"
                  value={card.expiry}
                  onChange={(e) => setCard((c) => ({ ...c, expiry: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="card-cvv">CVV</label>
                <input
                  id="card-cvv"
                  required
                  inputMode="numeric"
                  pattern="\d{3,4}"
                  value={card.cvv}
                  onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value }))}
                />
              </div>
            </div>

            <div className="summary-row summary-total">
              <span>Total due</span>
              <span>{formatMoney(totalPrice)}</span>
            </div>

            <div style={{ display: 'flex', gap: 10 }} className="mt-16">
              <button type="button" className="btn btn-secondary" onClick={() => setStep('details')}>
                Back
              </button>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Confirming…' : `Pay ${formatMoney(totalPrice)} & Confirm`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
