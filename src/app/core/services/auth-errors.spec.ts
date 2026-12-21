import { FirebaseError } from 'firebase/app';

import { describeAuthError } from './auth-errors';

describe('describeAuthError', () => {
  it('gives a plain explanation for wrong credentials', () => {
    const message = describeAuthError(new FirebaseError('auth/invalid-credential', 'x'));
    expect(message).toContain('don\u2019t match');
  });

  it('explains rate limiting', () => {
    expect(describeAuthError(new FirebaseError('auth/too-many-requests', 'x'))).toContain(
      'Too many',
    );
  });

  it('spots a bad API key in the Firebase config', () => {
    const error = new FirebaseError('auth/api-key-not-valid.-please-pass-a-valid-api-key.', 'x');
    expect(describeAuthError(error)).toContain('API key');
  });

  it('falls back to showing the code for anything unmapped', () => {
    expect(describeAuthError(new FirebaseError('auth/something-new', 'x'))).toContain(
      'auth/something-new',
    );
  });

  it('copes with errors that are not from Firebase', () => {
    expect(describeAuthError(new Error('boom'))).toMatch(/Sign-in failed/);
  });
});
