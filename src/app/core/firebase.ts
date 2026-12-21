import type { FirebaseOptions } from 'firebase/app';

/** True when the bits of config that Auth actually needs have been filled in. */
export function isFirebaseConfigured(config: FirebaseOptions): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}
