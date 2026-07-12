export const AIRPORTS = [
  { code: 'JFK', city: 'New York', name: 'John F. Kennedy Intl' },
  { code: 'LAX', city: 'Los Angeles', name: 'Los Angeles Intl' },
  { code: 'ORD', city: 'Chicago', name: "O'Hare Intl" },
  { code: 'SFO', city: 'San Francisco', name: 'San Francisco Intl' },
  { code: 'ATL', city: 'Atlanta', name: 'Hartsfield-Jackson Atlanta Intl' },
  { code: 'MIA', city: 'Miami', name: 'Miami Intl' },
  { code: 'LHR', city: 'London', name: 'Heathrow' },
  { code: 'DXB', city: 'Dubai', name: 'Dubai Intl' },
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi Intl' },
  { code: 'SIN', city: 'Singapore', name: 'Changi' },
  { code: 'SYD', city: 'Sydney', name: 'Kingsford Smith' },
  { code: 'HND', city: 'Tokyo', name: 'Haneda' },
];

export function airportLabel(code) {
  const a = AIRPORTS.find((x) => x.code === code);
  return a ? `${a.city} (${a.code})` : code;
}
