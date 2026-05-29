/** Centralised configuration for the DeadlineService. All time values are in milliseconds. */
export const DEADLINE_CONFIG = {
  /** API endpoint that returns the current deadline. */
  endpoint: '/api/deadline',

  /** Maximum number of retry attempts after a transient failure (network or timeout). */
  retryCount: 3,

  /** Starting backoff delay for the first retry. Doubles each subsequent attempt. */
  retryBaseDelayMs: 100,

  /** Upper bound on the backoff delay so retries do not stall indefinitely. */
  retryMaxDelayMs: 1600,

  /** HTTP request timeout. Requests that exceed this are treated as transient failures. */
  timeoutMs: 5000,

  /** localStorage key used to persist the last successful response for offline resilience. */
  localStorageCacheKey: 'deadline_cache',
} as const;

export type DeadlineConfig = typeof DEADLINE_CONFIG;
