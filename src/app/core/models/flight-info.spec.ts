import { FlightFormValue, toFlightPayload } from './flight-info';

const base: FlightFormValue = {
  airline: '  British Airways ',
  arrivalDate: '2027-03-14',
  arrivalTime: '09:45',
  flightNumber: ' ba  249 ',
  numOfGuests: '3',
  comments: '',
};

describe('toFlightPayload', () => {
  it('keeps the exact property names the API expects', () => {
    const payload = toFlightPayload(base);
    expect(Object.keys(payload).sort()).toEqual(
      ['airline', 'arrivalDate', 'arrivalTime', 'flightNumber', 'numOfGuests'].sort(),
    );
  });

  it('sends numOfGuests as a number even if the input gave a string', () => {
    const payload = toFlightPayload(base);
    expect(payload.numOfGuests).toBe(3);
    expect(typeof payload.numOfGuests).toBe('number');
  });

  it('trims text and normalises the flight number', () => {
    const payload = toFlightPayload(base);
    expect(payload.airline).toBe('British Airways');
    expect(payload.flightNumber).toBe('BA249');
  });

  it('produces an arrivalDate that new Date() understands', () => {
    const date = new Date(toFlightPayload(base).arrivalDate);
    expect(Number.isNaN(date.getTime())).toBe(false);
  });

  it('leaves comments out when nothing (or only whitespace) was entered', () => {
    expect('comments' in toFlightPayload({ ...base, comments: '   ' })).toBe(false);
  });

  it('includes trimmed comments when entered', () => {
    expect(toFlightPayload({ ...base, comments: ' Wheelchair at the gate ' }).comments).toBe(
      'Wheelchair at the gate',
    );
  });
});
