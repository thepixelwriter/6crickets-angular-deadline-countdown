import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DeadlineCountdownComponent } from './components/deadline-countdown/deadline-countdown.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, DeadlineCountdownComponent],
  template: `
    <main>
      <app-deadline-countdown></app-deadline-countdown>
    </main>
  `,
  styles: []
})
export class AppComponent {}
