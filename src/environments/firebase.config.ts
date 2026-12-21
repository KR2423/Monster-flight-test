import type { FirebaseOptions } from 'firebase/app';

// Firebase web app config for monster-reservation. Committed on purpose: these values
// identify the project and are public by design.
// measurementId is left out on purpose: the app doesn't use Analytics.
export const firebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyCq1B-wUFpLvGa33OWjDXfpg3AQhsh42aM',
  authDomain: 'monster-reservation.firebaseapp.com',
  projectId: 'monster-reservation',
  storageBucket: 'monster-reservation.firebasestorage.app',
  messagingSenderId: '987148164843',
  appId: '1:987148164843:web:e93d87046b3280d2e268ae',
};
