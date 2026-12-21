import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import {
  FlightInfoPayload,
  normalizeFlightNumber,
  toFlightPayload,
} from '../../../core/models/flight-info';
import { FlightService, FlightSubmissionError } from '../../../core/services/flight.service';
import { Alert } from '../../../shared/components/alert';
import { formatArrivalDate, formatArrivalTime } from '../arrival-format';
import {
  earliestArrivalIso,
  flightNumber,
  notInPast,
  realDate,
  trimmedText,
  wholeNumber,
} from '../flight-validators';

type Status = 'editing' | 'submitting' | 'submitted';

export const GUEST_LIMITS = { min: 1, max: 50 } as const;
export const COMMENTS_MAX = 500;

@Component({
  selector: 'app-flight-form',
  imports: [ReactiveFormsModule, Alert],
  templateUrl: './flight-form.html',
  styleUrl: './flight-form.css',
})
export class FlightForm {
  private readonly flights = inject(FlightService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** The traveller is finished and wants to leave. The page shell handles signing out. */
  readonly signOut = output<void>();

  protected readonly formatDate = formatArrivalDate;
  protected readonly formatTime = formatArrivalTime;

  protected readonly guestLimits = GUEST_LIMITS;
  protected readonly commentsMax = COMMENTS_MAX;
  protected readonly minDate = earliestArrivalIso();

  protected readonly status = signal<Status>('editing');
  protected readonly error = signal('');
  protected readonly submitted = signal<FlightInfoPayload | null>(null);

  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    airline: ['', [trimmedText(2, 60)]],
    arrivalDate: ['', [Validators.required, realDate, notInPast]],
    arrivalTime: ['', [Validators.required]],
    flightNumber: ['', [flightNumber]],
    numOfGuests: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(GUEST_LIMITS.min),
      Validators.max(GUEST_LIMITS.max),
      wholeNumber,
    ]),
    comments: ['', [Validators.maxLength(COMMENTS_MAX)]],
  });

  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    // The button is disabled while a request is in flight, but Enter in a field can
    // still fire ngSubmit, so check here too.
    if (this.status() === 'submitting') return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }

    const payload = toFlightPayload(this.form.getRawValue());

    this.error.set('');
    this.status.set('submitting');
    this.form.disable();

    try {
      await firstValueFrom(this.flights.submit(payload));
      this.submitted.set(payload);
      this.status.set('submitted');
      this.focusAfterRender('#confirmation-title');
    } catch (err) {
      this.error.set(
        err instanceof FlightSubmissionError
          ? err.message
          : 'Something went wrong while submitting your flight information. Please try again.',
      );
      this.status.set('editing');
      console.error('Flight submission failed', err);
    } finally {
      // Values stay put after a failure so nothing has to be retyped.
      this.form.enable();
    }
  }

  protected startOver(): void {
    this.form.reset();
    this.submitted.set(null);
    this.error.set('');
    this.status.set('editing');
    this.focusAfterRender('#airline');
  }

  /** Show the cleaned-up flight number as soon as the traveller leaves the field. */
  protected tidyFlightNumber(): void {
    const control = this.form.controls.flightNumber;
    const tidy = normalizeFlightNumber(control.value);
    if (tidy !== control.value) {
      control.setValue(tidy);
    }
  }

  protected tidyAirline(): void {
    const control = this.form.controls.airline;
    const tidy = control.value.trim().replace(/\s+/g, ' ');
    if (tidy !== control.value) {
      control.setValue(tidy);
    }
  }

  private focusAfterRender(selector: string): void {
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(),
      { injector: this.injector },
    );
  }

  private focusFirstInvalid(): void {
    queueMicrotask(() => {
      this.host.nativeElement.querySelector<HTMLElement>('.ng-invalid[formControlName]')?.focus();
    });
  }
}
