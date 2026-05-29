import { TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { DeadlineService } from './deadline.service';
import { DEADLINE_CONFIG } from '../deadline.config';
import { DeadlineError } from '../models/deadline.model';

describe('DeadlineService', () => {
  let service: DeadlineService;
  let httpMock: HttpTestingController;

  const endpoint = DEADLINE_CONFIG.endpoint;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(DeadlineService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ─── Countdown stream behaviour ───────────────────────────────────────────

  it('emits a countdown from secondsLeft and completes after emitting zero', fakeAsync(() => {
    const emitted: number[] = [];
    let completed = false;
    service.getCountdownSeconds().subscribe({
      next: (s) => emitted.push(s),
      complete: () => (completed = true),
    });

    httpMock.expectOne(endpoint).flush({ secondsLeft: 3 });
    // takeWhile(remaining > 0, true): emits 3,2,1 normally; emits 0 (inclusive) and completes.
    // tick needs to cover the 0 emission (at 3000ms) plus the cycle where -would-be -1
    // is NOT emitted (since takeWhile already completed at 0).
    tick(3000); // fires ticks 0→3, 1→2, 2→1, 3→0
    tick(0);    // flush any pending microtasks from the completion

    expect(emitted).toEqual([3, 2, 1, 0]);
    expect(completed).toBe(true);
  }));

  it('emits zero and completes when secondsLeft is already 0', fakeAsync(() => {
    const emitted: number[] = [];
    let completed = false;
    service.getCountdownSeconds().subscribe({
      next: (s) => emitted.push(s),
      complete: () => (completed = true),
    });

    httpMock.expectOne(endpoint).flush({ secondsLeft: 0 });
    // takeWhile(0 > 0, true): predicate immediately false → emits 0 (inclusive) → completes
    tick(0);

    expect(emitted).toEqual([0]);
    expect(completed).toBe(true);
    discardPeriodicTasks();
  }));

  it('emits the initial secondsLeft value on the first synchronous tick', fakeAsync(() => {
    const emitted: number[] = [];
    const sub = service.getCountdownSeconds().subscribe((s) => emitted.push(s));

    httpMock.expectOne(endpoint).flush({ secondsLeft: 5 });
    tick(0);

    expect(emitted[0]).toBe(5);
    sub.unsubscribe();
    discardPeriodicTasks();
  }));

  // ─── Response validation ──────────────────────────────────────────────────

  it('surfaces a validation error immediately when secondsLeft is missing (non-retryable)', fakeAsync(() => {
    let caughtError: DeadlineError | undefined;
    service.getCountdownSeconds().subscribe({ error: (e) => (caughtError = e) });

    // Validation errors are non-retryable: only the initial request is made
    httpMock.expectOne(endpoint).flush({});
    tick(0);

    expect(caughtError?.kind).toBe('validation');
    expect(caughtError?.retryable).toBe(false);
  }));

  it('surfaces a validation error when secondsLeft is a negative number', fakeAsync(() => {
    let caughtError: DeadlineError | undefined;
    service.getCountdownSeconds().subscribe({ error: (e) => (caughtError = e) });

    httpMock.expectOne(endpoint).flush({ secondsLeft: -1 });
    tick(0);

    expect(caughtError?.kind).toBe('validation');
  }));

  it('surfaces a validation error when secondsLeft is a non-integer float', fakeAsync(() => {
    let caughtError: DeadlineError | undefined;
    service.getCountdownSeconds().subscribe({ error: (e) => (caughtError = e) });

    httpMock.expectOne(endpoint).flush({ secondsLeft: 3.5 });
    tick(0);

    expect(caughtError?.kind).toBe('validation');
  }));

  it('surfaces a validation error when the response body is null', fakeAsync(() => {
    let caughtError: DeadlineError | undefined;
    service.getCountdownSeconds().subscribe({ error: (e) => (caughtError = e) });

    httpMock.expectOne(endpoint).flush(null);
    tick(0);

    expect(caughtError?.kind).toBe('validation');
    expect(caughtError?.retryable).toBe(false);
  }));

  it('accepts secondsLeft equal to zero as valid and emits it', fakeAsync(() => {
    const emitted: number[] = [];
    service.getCountdownSeconds().subscribe({ next: (s) => emitted.push(s) });

    httpMock.expectOne(endpoint).flush({ secondsLeft: 0 });
    tick(0);

    expect(emitted[0]).toBe(0);
    discardPeriodicTasks();
  }));

  it('accepts a large secondsLeft value and emits it on the first tick', fakeAsync(() => {
    const emitted: number[] = [];
    const sub = service.getCountdownSeconds().subscribe((s) => emitted.push(s));

    httpMock.expectOne(endpoint).flush({ secondsLeft: 86400 });
    tick(0);

    expect(emitted[0]).toBe(86400);
    sub.unsubscribe();
    discardPeriodicTasks();
  }));

  // ─── Network error handling ───────────────────────────────────────────────

  it('classifies an HTTP 500 response as a retryable network error', fakeAsync(() => {
    let caughtError: DeadlineError | undefined;
    service.getCountdownSeconds().subscribe({ error: (e) => (caughtError = e) });

    const error500 = { status: 500, statusText: 'Internal Server Error' };

    // 1 initial + retryCount retries, each with exponential backoff
    httpMock.expectOne(endpoint).flush('Server error', error500);
    for (let i = 0; i < DEADLINE_CONFIG.retryCount; i++) {
      const delay = Math.min(
        DEADLINE_CONFIG.retryBaseDelayMs * Math.pow(2, i),
        DEADLINE_CONFIG.retryMaxDelayMs
      );
      tick(delay);
      httpMock.expectOne(endpoint).flush('Server error', error500);
    }
    tick(0);

    expect(caughtError?.kind).toBe('network');
    expect(caughtError?.retryable).toBe(true);
  }));

  it('makes exactly retryCount + 1 requests for a retryable error', fakeAsync(() => {
    let requestCount = 0;
    service.getCountdownSeconds().subscribe({ error: () => undefined });

    httpMock.expectOne(endpoint).flush('error', { status: 500, statusText: 'Internal Server Error' });
    requestCount++;

    for (let i = 0; i < DEADLINE_CONFIG.retryCount; i++) {
      const delay = Math.min(
        DEADLINE_CONFIG.retryBaseDelayMs * Math.pow(2, i),
        DEADLINE_CONFIG.retryMaxDelayMs
      );
      tick(delay);
      httpMock.expectOne(endpoint).flush('error', { status: 500, statusText: 'Internal Server Error' });
      requestCount++;
    }
    tick(0);

    expect(requestCount).toBe(DEADLINE_CONFIG.retryCount + 1);
  }));

  it('classifies an HTTP 404 response as a non-retryable network error (no retries)', fakeAsync(() => {
    let caughtError: DeadlineError | undefined;
    service.getCountdownSeconds().subscribe({ error: (e) => (caughtError = e) });

    // Non-retryable (4xx): only the initial request is made
    httpMock.expectOne(endpoint).flush('Not found', { status: 404, statusText: 'Not Found' });
    tick(0);

    expect(caughtError?.kind).toBe('network');
    expect(caughtError?.retryable).toBe(false);
  }));
});
