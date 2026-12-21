import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { FirebaseError } from 'firebase/app';
import { vi } from 'vitest';

import { AuthService } from '../../../core/services/auth.service';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let el: HTMLElement;
  let auth: { configured: boolean; signIn: ReturnType<typeof vi.fn> };
  let router: Router;

  async function create(configured = true) {
    auth = { configured, signIn: vi.fn().mockResolvedValue(undefined) };
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginPage);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  function type(id: string, value: string) {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  async function submit() {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('validates before calling Firebase', async () => {
    await create();
    type('email', 'not-an-email');
    await submit();
    expect(auth.signIn).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Enter a valid email address.');
    expect(el.textContent).toContain('Enter your password.');
  });

  it('signs in and goes to the flight form', async () => {
    await create();
    type('email', ' agent@example.com ');
    type('password', 'secret123');
    await submit();
    expect(auth.signIn).toHaveBeenCalledWith('agent@example.com', 'secret123');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/flights');
  });

  it('returns to the page the guard bounced the user from', async () => {
    await create();
    fixture.componentRef.setInput('returnUrl', '/flights?x=1');
    type('email', 'agent@example.com');
    type('password', 'secret123');
    await submit();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/flights?x=1');
  });

  it('ignores a returnUrl that points off-site', async () => {
    await create();
    fixture.componentRef.setInput('returnUrl', '//evil.example');
    type('email', 'agent@example.com');
    type('password', 'secret123');
    await submit();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/flights');
  });

  it('shows a readable message when Firebase rejects the credentials', async () => {
    await create();
    auth.signIn.mockRejectedValue(new FirebaseError('auth/invalid-credential', 'x'));
    type('email', 'agent@example.com');
    type('password', 'wrong');
    await submit();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('don\u2019t match');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('explains what to do when Firebase has not been configured', async () => {
    await create(false);
    expect(el.textContent).toContain("Firebase isn't set up yet");
    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(true);
  });
});
