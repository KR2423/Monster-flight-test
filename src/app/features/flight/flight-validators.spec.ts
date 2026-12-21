import { FormControl } from '@angular/forms';

import { normalizeFlightNumber } from '../../core/models/flight-info';
import { earliestArrivalIso, flightNumber, trimmedText } from './flight-validators';

describe('flight validators', () => {
  it('normalises flight numbers', () => {
    expect(normalizeFlightNumber('  aa 1234 ')).toBe('AA1234');
    expect(normalizeFlightNumber('6e\t2045')).toBe('6E2045');
    expect(normalizeFlightNumber(null)).toBe('');
  });

  
  it('validates the normalised flight number', () => {
    expect(flightNumber(new FormControl(' aa 1234 '))).toBeNull();
    expect(flightNumber(new FormControl('ua15a'))).toBeNull();
    expect(flightNumber(new FormControl('   '))).toEqual({ required: true });
    expect(flightNumber(new FormControl('hello world'))).toEqual({ flightNumber: true });
  });

  it('measures text after trimming', () => {
    const airline = trimmedText(2, 60);
    expect(airline(new FormControl('   '))).toEqual({ required: true });
    expect(airline(new FormControl(' A '))).not.toBeNull();
    expect(airline(new FormControl('  Delta  '))).toBeNull();
  });

  it('allows arrivals from yesterday onwards', () => {
    expect(earliestArrivalIso(new Date(2026, 11, 21, 9, 0))).toBe('2026-12-20');
  });
});
