import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  Observable,
  catchError,
  map,
  retry,
  switchMap,
  takeWhile,
  throwError,
  timer,
  timeout,
} from 'rxjs';
import {
  DeadlineError,
  DeadlineResponse,
  isDeadlineError,
  isValidDeadlineResponse,
} from '../models/deadline.model';
import { DEADLINE_CONFIG } from '../deadline.config';

@Injectable({ providedIn: 'root' })
export class DeadlineService {
  constructor(private readonly http: HttpClient) {}

  /**
   * Emits remaining seconds until the deadline, ticking down once per second.
   * The stream completes after emitting zero.
   *
   * Transient failures (network errors, timeouts) are retried up to
   * {@link DEADLINE_CONFIG.retryCount} times using exponential backoff
   * (base {@link DEADLINE_CONFIG.retryBaseDelayMs}ms, capped at
   * {@link DEADLINE_CONFIG.retryMaxDelayMs}ms).
   *
   * Structural validation errors are not retried — they surface immediately
   * as a {@link DeadlineError} with kind `'validation'`.
   */
  getCountdownSeconds(): Observable<number> {
    return this.fetchDeadline().pipe(
      switchMap((deadline) =>
        timer(0, 1000).pipe(
          map((tick) => deadline.secondsLeft - tick),
          // remaining > 0 keeps emitting while positive; inclusive=true ensures
          // zero is the final emitted value before the stream completes.
          takeWhile((remaining) => remaining > 0, true)
        )
      )
    );
  }

  /**
   * Fetches and validates the /api/deadline response.
   * Applies a per-request timeout and exponential-backoff retry for transient errors.
   */
  private fetchDeadline(): Observable<DeadlineResponse> {
    return this.http.get<unknown>(DEADLINE_CONFIG.endpoint).pipe(
      timeout(DEADLINE_CONFIG.timeoutMs),
      map((raw) => {
        if (!isValidDeadlineResponse(raw)) {
          const err: DeadlineError = {
            kind: 'validation',
            message: 'API response missing or contains an invalid "secondsLeft" field',
            retryable: false,
          };
          throw err;
        }
        return raw;
      }),
      retry({
        count: DEADLINE_CONFIG.retryCount,
        delay: (error: unknown, attempt: number) => {
          const classified = this.classifyError(error);
          if (!classified.retryable) {
            return throwError(() => classified);
          }
          const delayMs = Math.min(
            DEADLINE_CONFIG.retryBaseDelayMs * Math.pow(2, attempt - 1),
            DEADLINE_CONFIG.retryMaxDelayMs
          );
          return timer(delayMs);
        },
      }),
      catchError((error) => throwError(() => this.classifyError(error)))
    );
  }

  /**
   * Maps raw thrown values to the structured {@link DeadlineError} interface.
   * Already-classified errors are returned unchanged.
   */
  private classifyError(error: unknown): DeadlineError {
    if (isDeadlineError(error)) {
      return error;
    }
    if (error instanceof Error && error.name === 'TimeoutError') {
      return {
        kind: 'timeout',
        message: `Request timed out after ${DEADLINE_CONFIG.timeoutMs}ms`,
        retryable: true,
      };
    }
    if (error instanceof HttpErrorResponse) {
      return {
        kind: 'network',
        message: `HTTP ${error.status}: ${error.statusText || 'Network error'}`,
        retryable: error.status === 0 || error.status >= 500,
      };
    }
    return {
      kind: 'unknown',
      message: error instanceof Error ? error.message : 'Failed to load deadline',
      retryable: false,
    };
  }
}
