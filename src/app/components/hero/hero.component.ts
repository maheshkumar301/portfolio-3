import { Component, OnInit, input, signal } from '@angular/core';
import {
  KPI_METRICS,
  RESUME_DOWNLOAD_NAME,
  RESUME_PDF_PATH,
} from '../../data/portfolio.data';

@Component({
  selector: 'app-hero',
  template: `
    <section class="hero" [class.is-ready]="isReady()" aria-label="Introduction and career numbers">
      <div class="hero-top">
        <div>
          <p class="hero-kicker">Software Engineer · Tiruvannamalai &amp; Chennai</p>
          <h1>
            <span class="line-mask"><span class="line-inner">3 years building web,</span></span>
            <span class="line-mask"><span class="line-inner">mobile &amp; desktop software.</span></span>
          </h1>
        </div>
        <div class="hero-aside">
          <p class="hero-lead">
            Full-stack, Flutter, and Electron.js engineer delivering healthcare billing &amp; HL7
            systems, offline POS terminals, logistics trackers, and production REST APIs.
          </p>
          <div class="actions">
            <a class="btn-solid" href="#works">View 07 Projects</a>
            <a
              class="btn-outline"
              [href]="resumePath"
              [attr.download]="resumeName"
            >
              Download Resume (PDF)
            </a>
            <button type="button" class="btn-outline" (click)="copyEmail()">
              {{ copied() ? 'Copied!' : 'Copy Email' }}
            </button>
          </div>
        </div>
      </div>

      <div class="ledger" aria-label="Key career numbers">
        @for (item of metrics; track item.title; let i = $index) {
          <div class="ledger-cell" data-reveal>
            <div class="ledger-num">
              <i>{{ displayValues()[i] }}</i>@if (item.suffix) {<span>{{ item.suffix }}</span>}
            </div>
            <div class="ledger-title">{{ item.title }}</div>
            <div class="ledger-note">{{ item.note }}</div>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .hero {
        padding: clamp(56px, 9vh, 108px) 0 clamp(44px, 6vh, 72px);
        overflow-x: hidden;
      }

      .hero-top {
        display: grid;
        grid-template-columns: 1fr;
        gap: 40px;
        align-items: end;
        padding-bottom: clamp(40px, 6vh, 64px);
        border-bottom: 1px solid var(--rule);
      }

      @media (min-width: 900px) {
        .hero-top {
          grid-template-columns: 1.3fr 0.7fr;
        }
      }

      .hero-kicker {
        font-family: var(--mono);
        font-size: 12px;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: var(--accent);
        margin-bottom: 18px;
      }

      .hero h1 {
        font-size: clamp(36px, 6vw, 76px);
        font-weight: 500;
        line-height: 0.99;
        letter-spacing: -0.035em;
      }

      .line-mask {
        display: block;
        overflow: hidden;
      }

      .line-inner {
        display: block;
        transform: translate3d(0, 105%, 0);
        transition: transform 0.85s var(--ease);
      }

      .hero.is-ready .line-inner {
        transform: translate3d(0, 0, 0);
      }

      .hero.is-ready .line-mask:nth-child(2) .line-inner {
        transition-delay: 0.08s;
      }

      .hero-aside {
        display: flex;
        flex-direction: column;
        gap: 22px;
      }

      .hero-lead {
        font-size: 16px;
        color: var(--fg-soft);
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .btn-solid {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 42px;
        padding: 0 20px;
        border-radius: 3px;
        background: var(--fg);
        color: var(--bg);
        font-size: 14px;
        font-weight: 500;
        transition: background 0.2s ease, color 0.2s ease, transform 0.25s var(--ease);
      }

      .btn-solid:hover {
        background: var(--accent);
        color: #ffffff;
        transform: translateY(-1px);
      }

      .btn-outline {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 42px;
        padding: 0 18px;
        border-radius: 3px;
        border: 1px solid var(--rule-strong);
        color: var(--fg);
        font-size: 14px;
        transition: border-color 0.2s ease, background 0.2s ease;
      }

      .btn-outline:hover {
        border-color: var(--fg);
        background: var(--bg-alt);
      }

      .ledger {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        border-bottom: 1px solid var(--rule);
      }

      @media (min-width: 780px) {
        .ledger {
          grid-template-columns: repeat(4, 1fr);
        }
      }

      .ledger-cell {
        padding: 26px 20px 26px 0;
        border-right: 1px solid var(--rule);
      }

      .ledger-cell:not(:first-child) {
        padding-left: 22px;
      }

      .ledger-cell:last-child {
        border-right: 0;
      }

      @media (max-width: 779px) {
        .ledger-cell:nth-child(2n) {
          border-right: 0;
        }
        .ledger-cell:nth-child(1),
        .ledger-cell:nth-child(2) {
          border-bottom: 1px solid var(--rule);
        }
        .ledger-cell:nth-child(odd) {
          padding-left: 0;
        }
      }

      .ledger-num {
        font-size: clamp(32px, 4vw, 48px);
        font-weight: 500;
        letter-spacing: -0.03em;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        margin-bottom: 8px;
      }

      .ledger-num i {
        font-style: normal;
      }

      .ledger-num span {
        color: var(--accent);
      }

      .ledger-title {
        font-size: 14px;
        font-weight: 500;
        margin-bottom: 2px;
      }

      .ledger-note {
        font-family: var(--mono);
        font-size: 11px;
        color: var(--fg-faint);
      }

      @media (prefers-reduced-motion: reduce) {
        .line-inner {
          transform: none;
          transition: none;
        }
      }
    `,
  ],
})
export class HeroComponent implements OnInit {
  readonly isReady = input<boolean>(false);

  protected readonly metrics = KPI_METRICS;
  protected readonly resumePath = RESUME_PDF_PATH;
  protected readonly resumeName = RESUME_DOWNLOAD_NAME;
  protected readonly copied = signal(false);
  protected readonly displayValues = signal<string[]>(
    KPI_METRICS.map((m) => String(m.target).padStart(m.pad, '0')),
  );

  ngOnInit(): void {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof requestAnimationFrame === 'undefined') return;

    const startT = performance.now();
    const dur = 900;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startT) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      this.displayValues.set(
        this.metrics.map((m) => String(Math.round(m.target * eased)).padStart(m.pad, '0')),
      );
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  protected copyEmail(): void {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText('maheshkumar30102@gmail.com')
      .then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2000);
      })
      .catch(() => {});
  }
}
