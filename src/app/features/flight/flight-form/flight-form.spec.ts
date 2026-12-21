import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';

import { FlightInfoPayload } from '../../../core/models/flight-info';
import { FlightService, FlightSubmissionError } from '../../../core/services/flight.service';
import { earliestArrivalIso, todayIso } from '../flight-validators';
import { FlightForm } from './flight-form';

class FakeFlightService {
  calls: FlightInfoPayload[] = [];
  response = new Subject<void>();

  submit(payload: FlightInfoPayload) {
    this.calls.push(payload);
    return this.response.asObservable();
  }
}

function nextYear(): string {
  const d = new Date();
  return `${d.getFullYear() + 1}-06-15`;
}

describe('FlightForm', () => {
  let fixture: ComponentFixture<FlightForm>;
  let el: HTMLElement;
  let api: FakeFlightService;

  beforeEach(async () => {
    api = new FakeFlightService();
    await TestBed.configureTestingModule({
      imports: [FlightForm],
      providers: [{ provide: FlightService, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(FlightForm);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  function type(id: string, value: string) {
    const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function fillValidForm() {
    type('airline', 'Qantas');
    type('flightNumber', 'qf 1');
    type('arrivalDate', nextYear());
    type('arrivalTime', '06:10');
    type('numOfGuests', '4');
  }

  async function submit() {
    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  // Let the component's promise chain finish, then render.
  async function settle() {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  const submitButton = () => el.querySelector<HTMLButtonElement>('button[type=submit]')!;

  it('does not call the API when required fields are empty', async () => {
    await submit();
    expect(api.calls).toHaveLength(0);
    const errors = Array.from(el.querySelectorAll('.field__error')).map((e) => e.textContent?.trim());
    expect(errors).toContain('Enter the airline name.');
    expect(errors).toContain('Enter the flight number.');
    expect(errors).toContain('Choose the arrival date.');
    expect(errors).toContain('Choose the arrival time.');
    expect(errors).toContain('Enter how many people are traveling, including you.');
  });

  it('rejects guest counts outside the allowed range and fractions', async () => {
    fillValidForm();
    type('numOfGuests', '0');
    await submit();
    expect(el.textContent).toContain('Enter a number between 1 and 50.');

    type('numOfGuests', '2.5');
    await fixture.whenStable();
    expect(el.textContent).toContain('Use a whole number.');
    expect(api.calls).toHaveLength(0);
  });

  it('rejects arrival dates in the past', async () => {
    fillValidForm();
    type('arrivalDate', '2001-01-01');
    await submit();
    expect(el.textContent).toContain('That date has already passed.');
    expect(api.calls).toHaveLength(0);
  });

  it('accepts today as an arrival date', async () => {
    fillValidForm();
    type('arrivalDate', todayIso());
    await submit();
    expect(api.calls).toHaveLength(1);
  });

  it('accepts yesterday, since the airport may be a day behind the traveller', async () => {
    fillValidForm();
    type('arrivalDate', earliestArrivalIso());
    await submit();
    expect(api.calls).toHaveLength(1);
  });

  it('rejects an airline made only of spaces', async () => {
    fillValidForm();
    type('airline', '    ');
    await submit();
    expect(el.textContent).toContain('Enter the airline name.');
    expect(api.calls).toHaveLength(0);
  });

  it('accepts a valid flight number typed with stray spaces and lower case', async () => {
    fillValidForm();
    type('flightNumber', '  aa 1234 ');
    await fixture.whenStable();
    expect(el.querySelector<HTMLInputElement>('#flightNumber')!.value).toBe('AA1234');
    await submit();
    expect(api.calls).toHaveLength(1);
    expect(api.calls[0].flightNumber).toBe('AA1234');
  });

  it('flags a malformed flight number', async () => {
    fillValidForm();
    type('flightNumber', 'not a flight');
    await submit();
    expect(el.textContent).toContain('airline code followed by the number');
  });

  it('sends a correctly shaped payload and only once, however many times it is submitted', async () => {
    fillValidForm();
    await submit();
    await submit();
    submitButton().click();
    await fixture.whenStable();

    expect(api.calls).toHaveLength(1);
    expect(api.calls[0]).toEqual({
      airline: 'Qantas',
      flightNumber: 'QF1',
      arrivalDate: nextYear(),
      arrivalTime: '06:10',
      numOfGuests: 4,
    });
    expect(submitButton().disabled).toBe(true);
    expect(submitButton().textContent).toContain('Submitting');
  });

  it('includes comments only when entered', async () => {
    fillValidForm();
    type('comments', 'Two large suitcases');
    await submit();
    expect(api.calls[0].comments).toBe('Two large suitcases');
  });

  async function confirmSubmission() {
    api.response.next();
    api.response.complete();
    await settle();
  }

  const button = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes(label),
    )!;

  it('shows the confirmation only after the API confirms, and can start over', async () => {
    fillValidForm();
    await submit();
    expect(el.textContent).not.toContain("You're all set!");

    await confirmSubmission();

    expect(el.textContent).toContain("You're all set!");
    expect(el.textContent).toContain('No further action is required.');
    expect(el.textContent).toContain('QF1');

    button('Submit another flight').click();
    await fixture.whenStable();

    expect(el.querySelector<HTMLInputElement>('#airline')!.value).toBe('');
    expect(el.textContent).not.toContain("You're all set!");
  });

  it('shows the arrival time exactly as typed, not shifted by the browser time zone', async () => {
    fillValidForm();
    type('arrivalTime', '02:30');
    await submit();
    await confirmSubmission();
    expect(el.textContent).toContain('2:30 AM');
    expect(el.textContent).toContain('local time at the arrival airport');
  });

  it('asks the page to sign out when the traveller is done', async () => {
    let signedOut = false;
    fixture.componentInstance.signOut.subscribe(() => (signedOut = true));
    fillValidForm();
    await submit();
    await confirmSubmission();
    button('Sign out').click();
    expect(signedOut).toBe(true);
  });

  it('shows the error and keeps what was typed when the API fails', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    fillValidForm();
    await submit();

    api.response.error(new FlightSubmissionError('server', 'The flight service is having problems.', 503));
    await settle();

    expect(el.querySelector('[role=alert]')?.textContent).toContain('having problems');
    expect(el.textContent).not.toContain("You're all set!");
    expect(el.querySelector<HTMLInputElement>('#airline')!.value).toBe('Qantas');
    expect(el.querySelector<HTMLInputElement>('#numOfGuests')!.value).toBe('4');
    expect(submitButton().disabled).toBe(false);
    expect(logged).toHaveBeenCalled();
  });
});
