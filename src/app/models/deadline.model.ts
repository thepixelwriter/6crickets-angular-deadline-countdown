export interface DeadlineResponse {
  secondsLeft: number;
}

export interface DeadlineCountdownState {
  seconds: number | null;
  loading: boolean;
  error: boolean;
}
