import { firebaseConfig } from './firebase.config';

export const environment = {
  production: false,
  firebase: firebaseConfig,
  flightApi: {
    url: 'https://us-central1-crm-sdk.cloudfunctions.net/flightInfoChallenge',
    // Challenge credential supplied with the brief. Anything in here ends up in the
    // browser bundle and can be read by anyone who opens dev tools. See README, "Security".
    token: 'WW91IG11c3QgYmUgdGhlIGN1cmlvdXMgdHlwZS4gIEJyaW5nIHRoaXMgdXAgYXQgdGhlIGludGVydmlldyBmb3IgYm9udXMgcG9pbnRzICEh',
    candidate: 'Keerthi',
    timeoutMs: 20_000,
  },
};
