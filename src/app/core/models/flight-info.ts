/** Shape the flightInfoChallenge endpoint expects. Property names must not change. */
export interface FlightInfoPayload {
  airline: string;
  arrivalDate: string;
  arrivalTime: string;
  flightNumber: string;
  numOfGuests: number;
  comments?: string;
}

/** Raw values as they come out of the reactive form. */
export interface FlightFormValue {
  airline: string;
  arrivalDate: string;
  arrivalTime: string;
  flightNumber: string;
  numOfGuests: number | string | null;
  comments: string;
}

/**
 * " ba 249 " -> "BA249". Spaces carry no meaning in a flight number, so they're
 * dropped entirely and the result is what gets validated and sent to the API.
 */
export function normalizeFlightNumber(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, '').toUpperCase();
}

export function toFlightPayload(value: FlightFormValue): FlightInfoPayload {
  const payload: FlightInfoPayload = {
    airline: value.airline.trim(),
    // <input type="date"> gives us YYYY-MM-DD, which `new Date()` parses fine.
    arrivalDate: value.arrivalDate,
    arrivalTime: value.arrivalTime,
    flightNumber: normalizeFlightNumber(value.flightNumber),
    numOfGuests: Number(value.numOfGuests),
  };

  const comments = value.comments.trim();
  if (comments) {
    payload.comments = comments;
  }

  return payload;
}
