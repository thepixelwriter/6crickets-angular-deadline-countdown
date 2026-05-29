import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, switchMap, takeWhile, throwError, timer } from 'rxjs';
import { DeadlineResponse } from '../models/deadline.model';

@Injectable({
  providedIn: 'root'
})
export class DeadlineService {
  private readonly endpoint = '/api/deadline';

  constructor(private readonly http: HttpClient) {}

  /**
   * Returns a countdown stream of remaining seconds until deadline.
   * The stream updates every second and completes once the deadline reaches zero.
   */
  getCountdownSeconds(): Observable<number> {
    return this.http.get<DeadlineResponse>(this.endpoint).pipe(
      switchMap((deadline) =>
        timer(0, 1000).pipe(
          map((tick) => deadline.secondsLeft - tick),
          // Keep the final zero emission and then complete.
          // Using takeWhile in the component would be an alternative,
          // but this keeps the stream self-contained.
          takeWhile((remaining) => remaining >= 0, true)
        )
      ),
      catchError((error) => {
        return throwError(() => new Error('Failed to load deadline')); 
      })
    );
  }
}
