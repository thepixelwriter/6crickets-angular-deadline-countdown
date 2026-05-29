import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DeadlineService } from '../../services/deadline.service';
import { DeadlineCountdownState } from '../../models/deadline.model';
import { catchError, map, of, startWith } from 'rxjs';

@Component({
  selector: 'app-deadline-countdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './deadline-countdown.component.html',
  styleUrls: ['./deadline-countdown.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeadlineCountdownComponent {
  readonly countdown$ = this.deadlineService.getCountdownSeconds().pipe(
    map((seconds) => ({ seconds, loading: false, error: false } as DeadlineCountdownState)),
    startWith({ seconds: null, loading: true, error: false } as DeadlineCountdownState),
    catchError(() => of({ seconds: 0, loading: false, error: true } as DeadlineCountdownState))
  );

  constructor(private readonly deadlineService: DeadlineService) {}
}
