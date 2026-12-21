import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { normalizeFlightNumber } from '../../core/models/flight-info';

/** A date as YYYY-MM-DD in the browser's own time zone (the format <input type="date"> uses). */
export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/**
 * Earliest arrival date we accept. The date is the calendar date at the arrival
 * airport, which can be a day behind the traveller's own clock (someone in Hyderabad
 * on the morning of the 21st, landing in Chicago on the evening of the 20th). So we
 * allow one day before "today" rather than rejecting a real arrival.
 */
export function earliestArrivalIso(now = new Date()): string {
  return todayIso(new Date(now.getTime() - 24 * 60 * 60 * 1000));
}

export const notInPast: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as string;
  if (!value) return null;
  return value < earliestArrivalIso() ? { pastDate: true } : null;
};

export const realDate: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as string;
  if (!value) return null;
  return Number.isNaN(new Date(value).getTime()) ? { invalidDate: true } : null;
};

export const wholeNumber: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  if (value === null || value === '') return null;
  return Number.isInteger(Number(value)) ? null : { wholeNumber: true };
};

/**
 * Like Validators.required/minLength/maxLength, but measured on the trimmed value,
 * so "   " doesn't count as an airline name.
 */
export function trimmedText(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = ((control.value as string | null) ?? '').trim();
    if (!value) return { required: true };
    if (value.length < min) return { minlength: { requiredLength: min, actualLength: value.length } };
    if (value.length > max) return { maxlength: { requiredLength: max, actualLength: value.length } };
    return null;
  };
}

/** Airline code (2 or 3 letters/digits), then 1 to 4 digits, optional suffix letter: BA249, 6E2045, UA15A. */
export const FLIGHT_NUMBER_PATTERN = /^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/;

export const flightNumber: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = normalizeFlightNumber(control.value as string);
  if (!value) return { required: true };
  return FLIGHT_NUMBER_PATTERN.test(value) ? null : { flightNumber: true };
};
