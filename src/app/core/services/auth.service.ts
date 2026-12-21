import { Injectable, computed, signal } from '@angular/core';
import { getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  User,
  browserLocalPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import { environment } from '../../../environments/environment';
import { isFirebaseConfigured } from '../firebase';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly configured = isFirebaseConfigured(environment.firebase);

  private readonly auth: Auth | null = null;
  private readonly currentUser = signal<User | null>(null);
  private readonly ready: Promise<void>;

  readonly user = this.currentUser.asReadonly();
  readonly email = computed(() => this.currentUser()?.email ?? '');
  readonly isSignedIn = computed(() => this.currentUser() !== null);

  constructor() {
    if (!this.configured) {
      this.ready = Promise.resolve();
      return;
    }

    const app = getApps()[0] ?? initializeApp(environment.firebase);

    // initializeAuth instead of getAuth: we only do email/password, so there's no need
    // to ship the popup/redirect code. Session survives refreshes and browser restarts.
    this.auth = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    });

    // Firebase restores the previous session asynchronously. Guards wait on this so a
    // refresh on /flights doesn't bounce a signed-in user to the login page.
    this.ready = new Promise((resolve) => {
      onAuthStateChanged(this.auth!, (user) => {
        this.currentUser.set(user);
        resolve();
      });
    });
  }

  async whenReady(): Promise<User | null> {
    await this.ready;
    return this.currentUser();
  }

  async signIn(email: string, password: string): Promise<void> {
    if (!this.auth) {
      throw new Error('Firebase is not configured.');
    }
    const { user } = await signInWithEmailAndPassword(this.auth, email, password);
    this.currentUser.set(user);
  }

  async signOut(): Promise<void> {
    if (this.auth) {
      await signOut(this.auth);
    }
    this.currentUser.set(null);
  }
}
