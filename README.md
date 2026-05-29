# 6crickets Angular Deadline Countdown

A production-ready Angular 18 standalone component solution for a deadline countdown.

## Architecture

| File | Responsibility |
|------|---------------|
| `src/app/deadline.config.ts` | Centralised constants: endpoint, timeouts, retry limits |
| `src/app/models/deadline.model.ts` | Types, discriminated-union errors, and response validation |
| `src/app/services/deadline.service.ts` | HTTP fetch with retry/timeout logic and countdown stream |
| `src/app/components/deadline-countdown/` | Standalone UI component (template, styles, spec) |
| `server.js` | Local Express backend that exposes `/api/deadline` |

## Key design decisions

### RxJS operators
- `switchMap` transitions from the HTTP response to a per-second timer stream.
- `timer(0, 1000)` produces a reliable tick-per-second that starts immediately.
- `takeWhile(..., true)` includes the final zero emission before completing.
- `timeout(5000)` on the HTTP request prevents indefinite hanging.
- `retry` with an exponential-backoff `delay` function retries transient failures up to three times (100 ms → 200 ms → 400 ms, capped at 1600 ms).

### Error handling
Errors are structured as `DeadlineError` objects with a `kind` discriminant:

| `kind` | Cause | Retryable |
|--------|-------|-----------|
| `timeout` | HTTP request exceeded 5 s | Yes |
| `network` | HTTP 0 or 5xx response | Yes (5xx only) |
| `validation` | `secondsLeft` missing, negative, or non-integer | No |
| `unknown` | Any other thrown value | No |

Non-retryable errors short-circuit the retry budget and surface immediately.

### Performance
- `ChangeDetectionStrategy.OnPush` minimises change detection cycles.
- The countdown is driven entirely by RxJS and consumed via the `async` pipe — no manual subscriptions or memory leaks.

### Accessibility
- The countdown container uses `role="timer"` and `aria-live="polite"` with `aria-atomic="true"`.
- The error paragraph uses `role="alert"` and `aria-live="assertive"` for immediate announcement.
- The loading paragraph uses `aria-busy="true"`.
- `@media (prefers-reduced-motion)` suppresses any future transition on the timer element.

## Assumptions

- The backend returns `{ "secondsLeft": <non-negative integer> }`.
- All countdown logic is relative to the `secondsLeft` value received at request time.
- The UI displays a single countdown at a time with no manual refresh.

## Setup

```bash
cd 6crickets-angular-deadline-countdown
npm install
```

## Run locally

1. Start the API server:

```bash
npm run start:api
```

2. In a second terminal, start the Angular app:

```bash
npm run start
```

3. Open `http://localhost:4200`.

## Run tests

```bash
npm test
```

To generate a coverage report:

```bash
npm run test:coverage
```

## Example output

- Backend healthy: `Seconds left to deadline: 3600`
- Countdown finished: `Deadline reached.`
- Backend unreachable: `HTTP 0: Network error` (after retries)
- Timeout: `Request timed out after 5000ms` (after retries)
- Bad response body: `API response missing or contains an invalid "secondsLeft" field` (immediate)
