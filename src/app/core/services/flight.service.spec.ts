import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { FlightInfoPayload } from '../models/flight-info';
import { FlightService, FlightSubmissionError } from './flight.service';

const payload: FlightInfoPayload = {
  airline: 'Delta',
  arrivalDate: '2027-01-05',
  arrivalTime: '16:20',
  flightNumber: 'DL 1102',
  numOfGuests: 2,
};

describe('FlightService', () => {
  let service: FlightService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FlightService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function send() {
    const result = firstValueFrom(service.submit(payload));
    const req = http.expectOne(environment.flightApi.url);
    return { result, req };
  }

  async function failureOf(result: Promise<void>): Promise<FlightSubmissionError> {
    try {
      await result;
    } catch (err) {
      expect(err).toBeInstanceOf(FlightSubmissionError);
      return err as FlightSubmissionError;
    }
    throw new Error('Expected the submission to fail');
  }

  it('POSTs the payload as JSON with the token and candidate headers', async () => {
    const { result, req } = send();

    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Content-Type')).toBe('application/json');
    expect(req.request.headers.get('token')).toBe(environment.flightApi.token);
    expect(req.request.headers.get('candidate')).toBe('Keerthi');
    expect(req.request.body).toEqual(payload);
    expect(JSON.parse(req.request.serializeBody() as string)).toEqual(payload);

    req.flush('true');
    await expect(result).resolves.toBeUndefined();
  });

  it('treats a 200 that is not `true` as a failure', async () => {
    const { result, req } = send();
    req.flush('false');
    expect((await failureOf(result)).reason).toBe('unexpected');
  });

  it('treats an unparseable 200 body as a failure', async () => {
    const { result, req } = send();
    req.flush('<html>oops</html>');
    expect((await failureOf(result)).reason).toBe('unexpected');
  });

  it('reports a 401 as a credentials problem', async () => {
    const { result, req } = send();
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    const error = await failureOf(result);
    expect(error.reason).toBe('unauthorized');
    expect(error.status).toBe(401);
  });

  it('reports a 422 as rejected details', async () => {
    const { result, req } = send();
    req.flush('false', { status: 422, statusText: 'Unprocessable Entity' });
    expect((await failureOf(result)).reason).toBe('rejected');
  });

  it('reports a 5xx as a server problem', async () => {
    const { result, req } = send();
    req.flush('', { status: 503, statusText: 'Service Unavailable' });
    expect((await failureOf(result)).reason).toBe('server');
  });

  it('reports a network failure', async () => {
    const { result, req } = send();
    req.error(new ProgressEvent('error'));
    const error = await failureOf(result);
    expect(error.reason).toBe('network');
    expect(error.message).toContain('internet connection');
  });

  it('does not let raw HttpErrorResponses leak out', async () => {
    const { result, req } = send();
    req.flush('teapot', { status: 418, statusText: "I'm a teapot" });
    const error = await failureOf(result);
    expect(error).not.toBeInstanceOf(HttpErrorResponse);
    expect(error.reason).toBe('unexpected');
  });
});
