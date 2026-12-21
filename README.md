# Flight Information Portal

A small Angular app where travellers submit their own arrival flight details. They sign in
with a Firebase email/password account, fill in a flight form, and the details are posted to the
`flightInfoChallenge` endpoint. The UI only reports success when that endpoint actually
confirms it.

![Flight form](docs/screenshots/dashboard-desktop.png)

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project layout](#project-layout)
- [Handing the project to someone else](#handing-the-project-to-someone-else)
- [Running it locally](#running-it-locally)
- [Firebase setup](#firebase-setup)
- [Creating login accounts](#creating-login-accounts)
- [API integration](#api-integration)
- [Security notes](#security-notes)
- [Deploying to Firebase Hosting](#deploying-to-firebase-hosting)
- [Pushing to GitHub](#pushing-to-github)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Handover checklist](#handover-checklist)
- [Known limitations](#known-limitations)

## Features

- Email/password sign-in through Firebase Authentication, with readable error messages
  (wrong password, too many attempts, network trouble, misconfigured project).
- Route guard on the flight form. Visiting `/flights` while signed out sends you to
  `/login` and brings you back after sign-in.
- Session survives page refreshes and browser restarts (Firebase's IndexedDB persistence).
  The guard waits for Firebase to restore the session before deciding, so refreshing on
  `/flights` doesn't flash the login page.
- If the session ends while the form is open (signed out in another tab, account disabled),
  the user is sent back to the login page.
- Flight form built with Reactive Forms: required markers, inline validation messages,
  sensible limits (1 to 50 travelers, whole numbers only, flight number format check,
  airline can't be just spaces, 500 character comment limit with a counter).
- Flight numbers are tidied as soon as you leave the field: `  aa 1234 ` becomes `AA1234`,
  and that normalised value is what gets validated and sent.
- Arrival date and time are treated as the clock at the arrival airport. They're never run
  through the browser's time zone, so 2:30 AM stays 2:30 AM even on a daylight saving
  change day. The date check allows yesterday too, because the airport can be a day behind
  the traveller (someone in India on the morning of the 21st landing in the US on the 20th).
- Submit button shows progress and is locked while a request is in flight, so double
  clicks or pressing Enter twice can't send duplicates.
- A clear finish: "You're all set! ... No further action is required.", a summary of the
  submitted details, a Sign out button, and a smaller "Submit another flight (if needed)"
  link. It never claims airport transport is confirmed, only that the details were received.
  On failure the error is explained and everything typed is kept.
- Wording is written for the travellers who fill in the form, not for staff.
- Responsive from phone to desktop. No `alert()` popups anywhere.

## Tech stack

| Area      | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Framework | Angular 22 (standalone components, signals, zoneless)          |
| Language  | TypeScript 6                                                   |
| Forms     | Angular Reactive Forms                                         |
| HTTP      | Angular `HttpClient` (fetch backend)                           |
| Auth      | Firebase JS SDK 13 (`firebase/auth`), email/password           |
| Hosting   | Firebase Hosting                                               |
| Styles    | Plain modern CSS with custom properties and nesting            |
| Tests     | Vitest via `ng test`                                           |

The Firebase SDK is used directly rather than through AngularFire. The app only needs
sign-in, sign-out and an auth-state listener, which is a few lines in one service, and it
keeps the dependency list short.

## Project layout

```
src/
  app/
    core/
      guards/auth.guard.ts           authGuard + guestGuard
      models/flight-info.ts          FlightInfoPayload and form -> payload mapping
      services/auth.service.ts       Firebase init, sign in/out, current user (signals)
      services/auth-errors.ts        Firebase error codes -> plain-English messages
      services/flight.service.ts     POST to the flight API, response/error handling
      firebase.ts                    "is Firebase configured?" check
    features/
      auth/login/                    login page
      dashboard/                     top bar + page shell around the form
      flight/flight-form/            the form, confirmation and error states
      flight/flight-validators.ts    date / number / flight-number validators
    shared/components/               alert banner, brand mark
    app.config.ts
    app.routes.ts
  environments/
    environment.ts                   dev settings (API URL, headers)
    environment.prod.ts              production settings (swapped in by ng build)
    firebase.config.example.ts       reference for the Firebase web config
    firebase.config.ts               Firebase web config for monster-reservation
  styles.css                         design tokens and shared UI pieces
scripts/ensure-firebase-config.mjs   recreates firebase.config.ts if it's ever missing
firebase.json                        Hosting config with SPA rewrite
.firebaserc                          deploy target: the monster-reservation project
.firebaserc.example                  template, if you ever point this at another project
```

## Handing the project to someone else

The project can be passed on as a zip (made without `node_modules`, `.angular` and `dist`,
which are rebuilt on the other machine). The person receiving it needs Node.js 20.19 or
newer, and a Google account that has been added to the `monster-reservation` Firebase
project (Firebase console > Project settings > Users and permissions, role Editor or
Firebase Hosting Admin). Then, on their laptop:

```bash
unzip flight-info-portal.zip -d flight-info-portal
cd flight-info-portal
npm install
npx firebase-tools login
npm run deploy
```

`npx firebase-tools login` opens a browser to sign in to Google. `npm run deploy` builds the
app and uploads it to `https://monster-reservation.web.app`. Nothing else needs setting up:
the Firebase config and the deploy target (`.firebaserc`) are included in the project.

To try it locally before deploying, run `npm start` and open http://localhost:4200.

## Running it locally

You need Node.js 20.19+ (22 or 24 recommended) and npm.

```bash
npm install
npm start
```

Open http://localhost:4200 and sign in with an account from the `monster-reservation`
Firebase project (see [Creating login accounts](#creating-login-accounts)).

The Firebase config is already in `src/environments/firebase.config.ts`. If that file is
ever deleted, the next `npm start` creates an empty one, and the login page then shows a
"Firebase isn't set up yet" notice until the values are pasted back in.

Other scripts:

| Command              | What it does                                           |
| -------------------- | ------------------------------------------------------ |
| `npm run build`      | Production build into `dist/flight-info-portal/browser` |
| `npm test`           | Runs the unit tests once                               |
| `npm run test:watch` | Runs the unit tests in watch mode                      |
| `npm run deploy`     | Builds, then deploys to Firebase Hosting               |

## Firebase setup

This only needs doing once per Firebase project.

1. Go to the [Firebase console](https://console.firebase.google.com/) and create a project
   (or pick an existing one). Google Analytics is not needed.
2. **Register a web app.** Project settings > General > "Your apps" > Add app > Web (`</>`).
   Give it a nickname. You can tick "Also set up Firebase Hosting" here or do it later.
3. **Copy the config.** On the same page, under "SDK setup and configuration", choose
   "Config" and copy the values into `src/environments/firebase.config.ts`:

   ```ts
   export const firebaseConfig: FirebaseOptions = {
     apiKey: '...',
     authDomain: 'your-project.firebaseapp.com',
     projectId: 'your-project',
     storageBucket: 'your-project.firebasestorage.app',
     messagingSenderId: '...',
     appId: '...',
   };
   ```

   Restart `npm start` afterwards.

   For CI you can skip the file and set `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`,
   `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID` and
   `FIREBASE_APP_ID` instead. `npm run build` writes the file from them if it doesn't exist.

4. **Turn on email/password sign-in.** Build > Authentication > Get started >
   Sign-in method > Email/Password > Enable > Save. (Leave "Email link" off.)
5. **Authorised domains.** Authentication > Settings > Authorized domains. `localhost` and
   your `*.web.app` / `*.firebaseapp.com` Hosting domains are there by default. Add any
   custom domain you put the app on.
6. **Stop people creating their own accounts (recommended).** The app has no sign-up page,
   but the Firebase Auth REST API will still create accounts if someone calls it directly.
   To prevent that, go to Authentication > Settings > User actions and turn off account
   creation (sign-up) by end users. Admins can still add users from the console. See
   [Users in Firebase projects](https://firebase.google.com/docs/auth/users).

## Creating login accounts

There is deliberately no sign-up screen. Accounts are created by whoever manages the
Firebase project:

1. Firebase console > Build > Authentication > Users > **Add user**.
2. Enter the email address and a password (at least 6 characters).
3. Click **Add user**.

To hand a demo account to a client, create something like `demo@yourcompany.com` with a
strong password and send the credentials through a password manager or another private
channel, not in the repository, a ticket, or plain email. You can disable or delete the
account from the same Users screen when the demo is over, and "Reset password" sends the
user a reset email.

## API integration

All API calls go through `FlightService` (`src/app/core/services/flight.service.ts`).

**Request**

```
POST https://us-central1-crm-sdk.cloudfunctions.net/flightInfoChallenge
Content-Type: application/json
token: <challenge token from environment.ts>
candidate: Keerthi
```

```json
{
  "airline": "American Airlines",
  "arrivalDate": "2026-12-20",
  "arrivalTime": "09:20",
  "flightNumber": "AA1234",
  "numOfGuests": 3,
  "comments": "Two large suitcases"
}
```

- All five required properties are always sent; `comments` is left out entirely when the
  field is blank.
- `numOfGuests` is converted to a number before sending.
- `arrivalDate` is the `YYYY-MM-DD` value from the date picker, which `new Date()` parses.
- `arrivalTime` is `HH:mm` (24-hour) from the time picker, local time at the arrival
  airport. Neither date nor time is converted to another time zone before sending.
- The flight number is trimmed, upper-cased and has its spaces removed (`aa 1234` becomes
  `AA1234`). The airline name is trimmed.

**How responses are handled**

| Response                        | What the user sees                                          |
| ------------------------------- | ----------------------------------------------------------- |
| `200` with body `true`          | Success confirmation and a summary of what was sent         |
| `200` with anything else        | Error: the service didn't confirm the submission            |
| `400` / `422`                   | Error: details weren't accepted, check the form             |
| `401` / `403`                   | Error: credentials refused, a configuration problem         |
| `5xx`                           | Error: service having problems, try again later             |
| Network failure (status `0`)    | Error: couldn't reach the service, check your connection    |
| No answer within 20 seconds     | Error: timed out, it may or may not have arrived            |

Errors are also logged to the browser console with their details. Form values are kept
after every failure.

**What the live endpoint actually did** (tested from this project on 19 Dec 2026, both
with curl and from the running app in Chrome):

- A valid request with both headers returned `200` and the body `true`. The app showed
  the confirmation.
- A missing or wrong `token` header returned `401` with the body `Unauthorized`.
- A payload with required fields missing returned `422` with the body `false`.
- CORS is open (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: *`), so
  the browser can call it directly from `localhost` or Firebase Hosting. No proxy needed.
- The endpoint accepted `numOfGuests` sent as a string, so it doesn't strictly type-check.
  The app sends a number anyway, as the spec requires.

## Security notes

- **The API token is not a secret once it's in the browser.** It lives in
  `src/environments/environment.ts` and gets compiled into the JavaScript bundle. Anyone
  can see it in dev tools or the network tab. That's acceptable for a static challenge
  token, but it is not secure storage, and "environment files" in Angular are just build
  constants, not a secrets mechanism.
- **If the token ever needs to be private**, move the call behind a small server-side proxy,
  for example a Firebase Cloud Function (2nd gen) that:
  1. checks the caller's Firebase ID token (sent by the app as `Authorization: Bearer ...`),
  2. adds the `token` and `candidate` headers from a secret
     (`firebase functions:secrets:set FLIGHT_API_TOKEN`),
  3. forwards the body to the flight API and passes the response back.

  Then point `flightApi.url` at the function (or a Hosting rewrite to it) and drop the token
  from the environment files. Cloud Functions need the Blaze (pay as you go) plan. This
  isn't built here because the brief treats the token as a public challenge value, and the
  API's open CORS policy means the direct call works.
- **Firebase web config** (`apiKey`, `appId`, ...) identifies the project; it isn't a
  password, and Google documents it as safe to ship to browsers, so it's committed with the
  code. Real protection comes from Authentication
  settings (disable self sign-up, authorised domains) and, if you add Firestore or Storage
  later, security rules.
- Never commit service account JSON files or `.env` files. Both are in `.gitignore`.
- The login page only follows `returnUrl` values that are in-app paths, so it can't be used
  to bounce users to another site.

## Deploying to Firebase Hosting

One-time setup:

```bash
npm install -g firebase-tools
firebase login
```

`.firebaserc` already points at `monster-reservation`. To deploy to a different project,
change the id in it or run `firebase use --add` and pick the project. You don't need `firebase init hosting`: `firebase.json` is already set up. If you do run it,
answer:

- Public directory: `dist/flight-info-portal/browser`
- Configure as a single-page app: **Yes**
- Set up automatic builds with GitHub: your choice
- Overwrite `index.html`: **No**

Each deploy:

```bash
npm install
npm run build
firebase deploy --only hosting
```

or just `npm run deploy`, which builds and deploys in one go (it uses `npx firebase-tools`,
so the global install isn't strictly required for that script).

The site will be at `https://monster-reservation.web.app`. `firebase.json` rewrites every path to
`index.html`, so refreshing on `/flights` or `/login` works. It also sets long cache headers
for hashed JS/CSS, `no-cache` on `index.html`, and a few basic security headers.

The build bakes in whatever is in `src/environments/firebase.config.ts`, so that file decides
which Firebase project the deployed site signs users in against.

## Pushing to GitHub

The repo's remote is called `orgin` and points at
`https://github.com/KR2423/Monster-flight-test`. After committing, push with:

```bash
git push -u orgin main
```

Before committing, run `git status` and check that none of these appear: `node_modules/`,
`dist/`, `.angular/`, or any service account `*.json` file.

## Testing

```bash
npm test
```

51 unit tests cover:

- payload mapping (exact property names, `numOfGuests` as a number, `comments` only when
  filled in, date parseable by `new Date()`),
- `FlightService` (POST method, `Content-Type`, `token` and `candidate` headers, JSON body,
  success only on `true`, handling of 200-but-not-true, 401, 422, 5xx, network errors),
- route guards (signed out goes to `/login?returnUrl=...`, signed in skips the login page),
- the login page (validation, redirect after sign-in, off-site `returnUrl` ignored, Firebase
  errors shown, "not configured" state),
- the flight form (required fields, blank airline, traveler limits, past dates, flight
  numbers with stray spaces, one request however many times submit is triggered,
  confirmation only after the API confirms, sign out from the confirmation, values kept
  after a failure),
- arrival formatting (2:30 AM on a daylight saving change day stays 2:30 AM). The suite
  passes with `TZ=America/New_York`, `TZ=Asia/Kolkata` and `TZ=Pacific/Auckland`,
- Firebase error message mapping.

Firebase itself is mocked in unit tests, so they run without a Firebase project.

**Needs a real Firebase project to check by hand:** signing in with a real account,
the session surviving a refresh, signing out, and the "too many attempts" lockout. During
development these flows were run end to end in Chrome with Firebase's auth endpoints
stubbed, and the form was submitted to the real flight API from the browser (it returned
`200 true`), but a final check against your own Firebase project is still worth doing.

## Screenshots

| Sign in | Flight form |
| ------- | ----------- |
| ![Login](docs/screenshots/login-desktop.png) | ![Form](docs/screenshots/dashboard-desktop.png) |

| Submitted | Submission failed |
| --------- | ----------------- |
| ![Success](docs/screenshots/success-desktop.png) | ![Failure](docs/screenshots/failure-desktop.png) |

| Submitted (mobile) |
| ------------------ |
| ![Success on mobile](docs/screenshots/success-mobile.png) |

| Tablet | Mobile |
| ------ | ------ |
| ![Tablet](docs/screenshots/dashboard-tablet.png) | ![Mobile](docs/screenshots/dashboard-mobile.png) |

Swap these for screenshots of your deployed site once it's live.

## Handover checklist

For whoever takes this over:

- [ ] Create or choose a Firebase project and register a web app.
- [x] Paste its config into `src/environments/firebase.config.ts` (done: monster-reservation).
- [ ] Enable Email/Password sign-in; consider disabling self sign-up.
- [ ] Add a demo user under Authentication > Users and share the login privately.
- [x] Set the project id in `.firebaserc` (done: monster-reservation).
- [ ] `npm run deploy`, then sign in on the live URL and submit a test flight.
- [ ] Add any custom domain to Hosting and to Auth's authorised domains.
- [ ] Decide whether the API token should move behind a proxy (see Security notes).

## Known limitations

- The API token is visible in the browser bundle (by design for this challenge, see above).
- The flight API's response is just `true`/`false`, so there's no reference number to show
  the user after submitting.
- Arrival time is taken as entered, with no time zone attached, and the API receives it
  that way. The form tells users to enter the local time at the arrival airport.
- The past-date check can't know the airport's time zone, so it allows one day of slack
  (yesterday onwards, by the traveller's own clock).
- "Contact guest support" has no phone number or email behind it yet. Add real contact
  details in `login-page.html` and `auth-errors.ts` if the client provides them.
- No password reset link on the login page; resets are done by an admin from the Firebase
  console. Adding one is a small change (`sendPasswordResetEmail`) if wanted.
- If the 20 second timeout hits, the request may still have reached the server. The message
  says so, but the app can't check.
