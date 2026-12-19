import { Injectable, signal } from '@angular/core';
import { ThemeMode } from '../data/portfolio.data';

const THEME_ORDER: ThemeMode[] = ['paper', 'sage', 'charcoal'];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<ThemeMode>('paper');
  private idx = 0;

  cycle(): void {
    this.idx = (this.idx + 1) % THEME_ORDER.length;
    const next = THEME_ORDER[this.idx];
    this.theme.set(next);

    if (typeof document !== 'undefined') {
      if (next === 'paper') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', next);
      }
    }
  }
}
