import { formatArrivalDate, formatArrivalTime } from './arrival-format';

describe('arrival formatting', () => {
  it('formats the date without moving it to another day', () => {
    expect(formatArrivalDate('2026-12-20')).toBe('December 20, 2026');
    expect(formatArrivalDate('2027-01-01')).toBe('January 1, 2027');
  });

  it('formats times exactly as entered', () => {
    expect(formatArrivalTime('09:20')).toBe('9:20 AM');
    expect(formatArrivalTime('21:05')).toBe('9:05 PM');
    expect(formatArrivalTime('00:15')).toBe('12:15 AM');
  });

  // 2:30 AM on 14 March 2027 doesn't exist in US Eastern time (clocks jump from 2:00 to
  // 3:00), so going through a local Date there shows 3:30 AM. These helpers never use the
  // browser's zone; run the suite with TZ=America/New_York to see this still passes.
  it('keeps 2:30 AM on a daylight saving change day', () => {
    expect(formatArrivalDate('2027-03-14')).toBe('March 14, 2027');
    expect(formatArrivalTime('02:30')).toBe('2:30 AM');
  });

  it('passes through values it cannot parse', () => {
    expect(formatArrivalDate('soon')).toBe('soon');
    expect(formatArrivalTime('late')).toBe('late');
  });
});
