import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { authGuard, guestGuard } from './auth.guard';

function setup(user: object | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { whenReady: () => Promise.resolve(user) } },
    ],
  });
  return TestBed.inject(Router);
}

const route = {} as ActivatedRouteSnapshot;
const state = (url: string) => ({ url }) as RouterStateSnapshot;

describe('authGuard', () => {
  it('lets a signed-in user through', async () => {
    setup({ uid: 'abc' });
    const result = await TestBed.runInInjectionContext(() => authGuard(route, state('/flights')));
    expect(result).toBe(true);
  });

  it('sends everyone else to /login and remembers where they were going', async () => {
    const router = setup(null);
    const result = await TestBed.runInInjectionContext(() => authGuard(route, state('/flights')));
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fflights');
  });
});

describe('guestGuard', () => {
  it('shows the login page when nobody is signed in', async () => {
    setup(null);
    const result = await TestBed.runInInjectionContext(() => guestGuard(route, state('/login')));
    expect(result).toBe(true);
  });

  it('skips the login page for a signed-in user', async () => {
    const router = setup({ uid: 'abc' });
    const result = await TestBed.runInInjectionContext(() => guestGuard(route, state('/login')));
    expect(router.serializeUrl(result as UrlTree)).toBe('/flights');
  });
});
