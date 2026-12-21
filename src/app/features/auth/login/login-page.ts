import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { describeAuthError } from '../../../core/services/auth-errors';
import { AuthService } from '../../../core/services/auth.service';
import { Alert } from '../../../shared/components/alert';
import { BrandMark } from '../../../shared/components/brand-mark';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, Alert, BrandMark],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Bound from ?returnUrl= when the guard sent us here. */
  readonly returnUrl = input<string>();

  protected readonly configured = this.auth.configured;
  protected readonly signingIn = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected showError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected async signIn(): Promise<void> {
    if (this.signingIn()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.error.set('');
    this.signingIn.set(true);
    this.form.disable();

    try {
      await this.auth.signIn(email.trim(), password);
      await this.router.navigateByUrl(this.safeReturnUrl());
    } catch (err) {
      this.error.set(describeAuthError(err));
      this.form.controls.password.reset();
    } finally {
      this.signingIn.set(false);
      this.form.enable();
    }
  }

  // Only follow in-app paths, never something like //evil.example.
  private safeReturnUrl(): string {
    const url = this.returnUrl();
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/flights';
  }
}
