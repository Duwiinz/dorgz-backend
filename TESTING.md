# Testing Guide

This backend uses Jest, ts-jest, Supertest, and the Firebase Emulator Suite.
Integration tests run against the real Express app and the Firestore emulator.
External providers such as Paystack are mocked at the service boundary.

## Structure

```text
tests/
  integration/
    payment/
    organization/
    subscription/
    auth/
    health/
  helpers/
    factories.ts
    firestore.ts
    auth.ts
    requests.ts
    assertions.ts
  mocks/
    paystack.mock.ts
    logger.mock.ts
  setup/
    setup.ts
    teardown.ts
    firebase.ts
    environment.ts
    cleanup.ts
  fixtures/
    organizations.ts
    payments.ts
    subscriptions.ts
```

## Environment

Tests load `.env.test` and force `NODE_ENV=test`.
The Firebase Admin SDK connects to `FIRESTORE_EMULATOR_HOST`.
Tests must never use production Firebase credentials or production Firestore.

## Commands

```bash
npm test
npm run test:integration
npm run test:watch
npm run test:coverage
npm run emulator:start
npm run emulator:test
```

`npm test` runs the Firestore emulator through `firebase emulators:exec`.
Use `npm run emulator:start` when you want to inspect emulator data manually.

## Writing Tests

Place API and service integration tests under `tests/integration/<module>`.
Use `tests/helpers/requests.ts` for HTTP calls and `tests/helpers/factories.ts`
for Firestore documents. Seed data with `seedDatabase()` and assert response
shape with `tests/helpers/assertions.ts`.

Firestore is cleaned before and after each test. Keep tests independent and do
not depend on execution order.

## Mocking

Mock only external dependencies. Paystack is mocked in `tests/mocks/paystack.mock.ts`.
Do not mock Firestore, Express, controllers, services, or business logic in
integration tests.

## Coverage

Run:

```bash
npm run test:coverage
```

Reports are written to `coverage/` in text, lcov, HTML, and JSON summary forms.
Coverage thresholds are intentionally not enforced yet.

## CI

GitHub Actions runs on push and pull request with Node.js 22. The workflow
installs dependencies, runs typecheck, builds the project, and runs the Jest
suite through the Firebase emulator.

## Troubleshooting

If tests try to reach production Firestore, confirm `.env.test` contains
`FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` and that tests are run with
`NODE_ENV=test`.

If the emulator port is already in use, stop the existing emulator process or
change the Firestore port in both `firebase.json` and `.env.test`.

If Jest cannot load `jest.config.ts`, confirm `ts-node` is installed.
