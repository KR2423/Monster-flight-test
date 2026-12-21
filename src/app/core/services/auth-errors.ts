import { FirebaseError } from 'firebase/app';

const messages: Record<string, string> = {
  'auth/invalid-credential': 'That email and password don\u2019t match an account. Check both and try again.',
  'auth/wrong-password': 'That email and password don\u2019t match an account. Check both and try again.',
  'auth/user-not-found': 'That email and password don\u2019t match an account. Check both and try again.',
  'auth/invalid-email': 'That doesn\u2019t look like a valid email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/user-disabled': 'This account has been disabled. Please contact guest support.',
  'auth/too-many-requests':
    'Too many failed attempts. Wait a few minutes before trying again.',
  'auth/network-request-failed':
    'Couldn\u2019t reach the sign-in service. Check your internet connection.',
  'auth/operation-not-allowed':
    'Email/password sign-in isn\u2019t enabled for this Firebase project yet.',
  'auth/configuration-not-found':
    'Authentication hasn\u2019t been set up for this Firebase project yet.',
  'auth/admin-restricted-operation':
    'This action isn\u2019t available. Please contact guest support.',
  'auth/invalid-api-key': 'The Firebase configuration for this app is invalid (bad API key).',
};

export function describeAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code.startsWith('auth/api-key-not-valid')) {
      return messages['auth/invalid-api-key'];
    }
    return messages[error.code] ?? `Sign-in failed (${error.code}). Please try again.`;
  }
  return 'Sign-in failed for an unknown reason. Please try again.';
}
