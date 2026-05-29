# 6crickets Angular Deadline Countdown

A production-ready Angular 18 standalone component solution for a deadline countdown.

## Architecture

- `src/app/components/deadline-countdown/` contains the reusable countdown component.
- `src/app/services/deadline.service.ts` encapsulates HTTP access and RxJS countdown logic.
- `src/app/models/deadline.model.ts` defines strong typings for API and UI state.
- `server.js` provides a small local backend exposing `/api/deadline`.
- `src/main.ts` bootstraps the application using Angular standalone components and `provideHttpClient()`.

## Why these RxJS operators

- `switchMap` loads the deadline and switches to a timer stream.
- `timer(0, 1000)` creates a reliable per-second countdown source.
- `map` calculates remaining seconds on each tick.
- `takeWhile(..., true)` keeps the zero emission and completes cleanly.
- `catchError` is used in the component to degrade gracefully when the backend fails.

## Performance considerations

- `ChangeDetectionStrategy.OnPush` on the component reduces change detection overhead.
- The countdown stream is driven by RxJS and rendered via the `async` pipe, so there are no manual subscriptions or memory leaks.
- The component is standalone and can be imported into larger Angular modules or feature stacks.

## Assumptions

- The backend returns a JSON object with `secondsLeft`.
- `secondsLeft` is a non-negative integer.
- The UI only needs to display countdown state and a failure message.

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

## Example output

- When the backend is healthy: `Seconds left to deadline: 3600`
- When the deadline reaches 0: `Deadline reached.`
- When backend fails: `Unable to load deadline information. Please refresh or try again later.`
