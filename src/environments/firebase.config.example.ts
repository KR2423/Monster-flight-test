import type { FirebaseOptions } from 'firebase/app';

// Copy of the web app config from Firebase console:
// Project settings > General > Your apps > SDK setup and configuration > Config.
//
// This file is only a reference. The app reads src/environments/firebase.config.ts.
// If that file goes missing, `npm start`, `npm run build` and `npm test` recreate it
// (from FIREBASE_* environment variables if they're set, otherwise empty).
export const firebaseConfig: FirebaseOptions = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
