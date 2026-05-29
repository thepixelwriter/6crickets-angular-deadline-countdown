import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { catchError, map, of, startWith } from 'rxjs';
import { DeadlineService } from '../../services/deadline.service';
import {
  DeadlineCountdownState,
  isDeadlineError,
} from '../../models/deadline.model';

@Component({
  selector: 'app-deadline-countdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './deadline-countdown.component.html',
  styleUrls: ['./deadline-countdown.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeadlineCountdownComponent {
  /**
   * Single stream that drives all template states: loading, error, and countdown.
   * Uses OnPush change detection — the async pipe handles markForCheck automatically.
   */
  readonly countdown$ = this.deadlineService.getCountdownSeconds().pipe(
    map((seconds): DeadlineCountdownState => ({ seconds, loading: false, error: false })),
    startWith<DeadlineCountdownState>({ seconds: null, loading: true, error: false }),
    catchError((err: unknown) =>
      of<DeadlineCountdownState>({
        seconds: null,
        loading: false,
        error: true,
        errorMessage: this.toErrorMessage(err),
      })
    )
  );

  constructor(private readonly deadlineService: DeadlineService) {}

  private toErrorMessage(err: unknown): string {
    if (isDeadlineError(err)) {
      return err.message;
    }
    if (err instanceof Error) {
      return err.message;
    }
    return 'Unable to load deadline information. Please refresh or try again later.';
  }
}
