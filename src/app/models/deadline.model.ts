/** Shape of the JSON body returned by the /api/deadline endpoint. */
export interface DeadlineResponse {
  secondsLeft: number;
}

/** Snapshot of the countdown UI state driven through the async pipe. */
export interface DeadlineCountdownState {
  seconds: number | null;
  loading: boolean;
  error: boolean;
  errorMessage?: string;
}

/** Discriminated union of error categories that the service can surface. */
export type DeadlineErrorKind = 'timeout' | 'network' | 'validation' | 'unknown';

/** Structured error thrown by DeadlineService instead of raw Error objects. */
export interface DeadlineError {
  kind: DeadlineErrorKind;
  message: string;
  /** Whether a retry is likely to succeed. Non-retryable errors bypass backoff logic. */
  retryable: boolean;
}

/**
 * Validates that an unknown API response conforms to {@link DeadlineResponse}.
 *
 * Requirements:
 *  - value must be a non-null object
 *  - secondsLeft must be a finite, non-negative integer
 */
export function isValidDeadlineResponse(value: unknown): value is DeadlineResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  const secondsLeft = obj['secondsLeft'];
  return (
    typeof secondsLeft === 'number' &&
    Number.isFinite(secondsLeft) &&
    Number.isInteger(secondsLeft) &&
    secondsLeft >= 0
  );
}

/** Type guard for the structured DeadlineError interface. */
export function isDeadlineError(value: unknown): value is DeadlineError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    'message' in value &&
    'retryable' in value
  );
}
