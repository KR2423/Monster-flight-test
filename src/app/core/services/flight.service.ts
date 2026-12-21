import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, TimeoutError, catchError, map, throwError, timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import { FlightInfoPayload } from '../models/flight-info';

export type SubmissionFailure = 'network' | 'timeout' | 'unauthorized' | 'rejected' | 'server' | 'unexpected';

export class FlightSubmissionError extends Error {
  constructor(
    readonly reason: SubmissionFailure,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'FlightSubmissionError';
  }
}

@Injectable({ providedIn: 'root' })
export class FlightService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.flightApi;

  /**
   * Sends flight details to the challenge endpoint.
   *
   * The endpoint answers a good request with HTTP 200 and the JSON body `true`.
   * Anything else, including a 200 with a different body, is treated as a failure,
   * so the UI never claims success the server didn't actually confirm.
   */
  submit(payload: FlightInfoPayload): Observable<void> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      token: this.api.token,
      candidate: this.api.candidate,
    });

    return this.http
      .post(this.api.url, payload, { headers, observe: 'response', responseType: 'text' })
      .pipe(
        timeout({ first: this.api.timeoutMs }),
        map((response) => {
          if (!isConfirmation(response.body)) {
            throw new FlightSubmissionError(
              'unexpected',
              'We couldn\u2019t confirm that your flight information was received. Please try again.',
              response.status,
            );
          }
        }),
        catchError((error: unknown) => throwError(() => toSubmissionError(error))),
      );
  }
}

function isConfirmation(body: string | null): boolean {
  if (body === null) return false;
  try {
    return JSON.parse(body) === true;
  } catch {
    return false;
  }
}

function toSubmissionError(error: unknown): FlightSubmissionError {
  if (error instanceof FlightSubmissionError) return error;

  if (error instanceof TimeoutError) {
    return new FlightSubmissionError(
      'timeout',
      'We didn\u2019t get a reply in time. Your flight information may still have gone through, so please contact guest support before submitting it again.',
    );
  }

  if (error instanceof HttpErrorResponse) {
    const { status } = error;

    if (status === 0) {
      return new FlightSubmissionError(
        'network',
        'We couldn\u2019t send your flight information. Check your internet connection and try again.',
        status,
      );
    }
    if (status === 401 || status === 403) {
      return new FlightSubmissionError(
        'unauthorized',
        `We couldn\u2019t submit your flight information because of a problem on our side (HTTP ${status}). Please try again later or contact guest support.`,
        status,
      );
    }
    if (status === 400 || status === 422) {
      return new FlightSubmissionError(
        'rejected',
        `Your flight information wasn\u2019t accepted (HTTP ${status}). Please check the form and try again.`,
        status,
      );
    }
    if (status >= 500) {
      return new FlightSubmissionError(
        'server',
        `Our system is having problems right now (HTTP ${status}). Please try again in a few minutes.`,
        status,
      );
    }
    return new FlightSubmissionError(
      'unexpected',
      `Something went wrong while submitting your flight information (HTTP ${status}). Please try again.`,
      status,
    );
  }

  return new FlightSubmissionError('unexpected', 'Something went wrong while submitting your flight information. Please try again.');
}
