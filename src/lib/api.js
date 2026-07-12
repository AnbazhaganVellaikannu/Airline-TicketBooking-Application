async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await res.json() : null;
  if (!res.ok) {
    throw new Error(body?.error || `Request failed (${res.status})`);
  }
  return body;
}

export function searchFlights({ origin, destination, date }) {
  const params = new URLSearchParams({ origin, destination, date });
  return request(`/api/flights?${params.toString()}`);
}

export function getFlight(id) {
  return request(`/api/flights/${id}`);
}

export function createBooking(payload) {
  return request('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getMyBookings() {
  return request('/api/bookings');
}

export function getBooking(id) {
  return request(`/api/bookings/${id}`);
}

export function cancelBooking(id) {
  return request(`/api/bookings/${id}/cancel`, { method: 'POST' });
}
