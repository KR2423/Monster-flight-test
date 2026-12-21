import { Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { BrandMark } from '../../shared/components/brand-mark';
import { FlightForm } from '../flight/flight-form/flight-form';

@Component({
  selector: 'app-dashboard-page',
  imports: [BrandMark, FlightForm],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly email = this.auth.email;
  protected readonly signingOut = signal(false);

  constructor() {
    // If the session ends while the page is open (signed out in another tab, account
    // disabled, token revoked), don't leave the form sitting there.
    effect(() => {
      if (!this.auth.isSignedIn()) {
        this.router.navigate(['/login']);
      }
    });
  }

  protected async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    try {
      await this.auth.signOut();
      await this.router.navigate(['/login']);
    } finally {
      this.signingOut.set(false);
    }
  }
}
