import { Component, inject, input, output } from '@angular/core';
import { ThemeMode } from '../../data/portfolio.data';
import { LeadGateService } from '../../services/lead-gate.service';

@Component({
  selector: 'app-header',
  template: `
    <header class="chrome">
      <div class="chrome-inner">
        <a href="#top" class="mark">Maheshkumar S</a>
        <nav class="nav" aria-label="Primary navigation">
          <a href="#experience">Experience</a>
          <a href="#works">Work (08)</a>
          <a href="#skills">Stack (26)</a>
          <button type="button" class="nav-link" (click)="openResume()">Resume</button>
          <button
            type="button"
            class="theme-btn"
            id="theme-btn"
            aria-label="Switch color theme"
            (click)="cycleTheme.emit()"
          >
            Theme: {{ themeLabel(theme()) }}
          </button>
          <a class="nav-cta" href="#contact">Contact</a>
        </nav>
      </div>
    </header>
  `,
  styles: [
    `
      .chrome {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 50;
        background: var(--bg);
        border-bottom: 1px solid var(--rule);
        padding: max(12px, calc(env(safe-area-inset-top, 0px) + 10px)) clamp(16px, 4vw, 40px) 12px;
        overflow-x: hidden;
      }

      .chrome-inner {
        max-width: var(--max-w);
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
      }

      .mark {
        font-weight: 600;
        font-size: 15px;
        letter-spacing: -0.015em;
        white-space: nowrap;
      }

      .nav {
        display: flex;
        align-items: center;
        gap: clamp(16px, 2.6vw, 32px);
      }

      .nav a,
      .nav .nav-link {
        font-size: 14px;
        color: var(--fg-soft);
        transition: color 0.2s ease;
      }

      .nav a:hover,
      .nav .nav-link:hover {
        color: var(--fg);
      }

      .nav .theme-btn {
        font-family: var(--mono);
        font-size: 11.5px;
        letter-spacing: 0.04em;
        color: var(--fg-soft);
        border: 1px solid var(--rule-strong);
        padding: 6px 12px;
        border-radius: 3px;
        white-space: nowrap;
        transition: border-color 0.2s ease, color 0.2s ease;
      }

      .nav .theme-btn:hover {
        border-color: var(--fg);
        color: var(--fg);
      }

      .nav .nav-cta {
        color: var(--bg);
        background: var(--fg);
        padding: 8px 16px;
        font-weight: 500;
        border-radius: 3px;
        transition: background 0.2s ease, color 0.2s ease;
      }

      .nav .nav-cta:hover {
        background: var(--accent);
        color: #ffffff;
      }

      @media (max-width: 680px) {
        .chrome-inner {
          gap: 10px;
        }
        .nav {
          gap: 10px;
        }
        .nav .theme-btn {
          padding: 5px 8px;
          font-size: 11px;
        }
        .nav .nav-cta {
          padding: 7px 12px;
          font-size: 13px;
        }
        .nav a:not(.nav-cta),
        .nav .nav-link {
          display: none;
        }
      }

      @media (max-width: 420px) {
        .mark {
          font-size: 13.5px;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .nav {
          gap: 6px;
          flex-shrink: 0;
        }
        .nav .theme-btn {
          padding: 4px 6px;
          font-size: 10px;
        }
        .nav .nav-cta {
          padding: 6px 10px;
          font-size: 12px;
        }
      }
    `,
  ],
})
export class HeaderComponent {
  private readonly gate = inject(LeadGateService);

  readonly theme = input.required<ThemeMode>();
  readonly cycleTheme = output<void>();

  protected openResume(): void {
    this.gate.openResumeModal();
  }

  protected themeLabel(mode: ThemeMode): string {
    if (mode === 'sage') return 'Sage';
    if (mode === 'charcoal') return 'Charcoal';
    return 'Paper';
  }
}
