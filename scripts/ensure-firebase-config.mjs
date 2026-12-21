// Makes sure src/environments/firebase.config.ts exists before Angular compiles.
//
// - If the file is already there, leave it alone.
// - Otherwise build it from FIREBASE_* env vars (handy in CI), or write an empty one
//   so the app still compiles and the login page shows a "not configured" notice.
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const target = fileURLToPath(new URL('../src/environments/firebase.config.ts', import.meta.url));

if (existsSync(target)) process.exit(0);

const fromEnv = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
};

const filledFromEnv = Boolean(fromEnv.apiKey && fromEnv.projectId && fromEnv.appId);

const body = Object.entries(fromEnv)
  .map(([key, value]) => `  ${key}: ${JSON.stringify(filledFromEnv ? (value ?? '') : '')},`)
  .join('\n');

const header = filledFromEnv
  ? '// Generated from FIREBASE_* environment variables.'
  : '// Paste your Firebase web app config here (Firebase console > Project settings >\n' +
    '// Your apps > SDK setup and configuration).';

writeFileSync(
  target,
  `import type { FirebaseOptions } from 'firebase/app';\n\n${header}\n` +
    `export const firebaseConfig: FirebaseOptions = {\n${body}\n};\n`,
);

if (filledFromEnv) {
  console.log('firebase.config.ts written from environment variables.');
} else {
  console.warn(
    '\n  src/environments/firebase.config.ts was missing, so an empty one was created.\n' +
      "  Sign-in won't work until you paste your Firebase web config into it (see README).\n",
  );
}
