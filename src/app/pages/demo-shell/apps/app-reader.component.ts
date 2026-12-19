import { Component, ElementRef, NgZone, OnDestroy, computed, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-live-reader',
  template: `
    <div class="read-grid">
      <div class="box">
        <span class="lbl">TELEPROMPTER &amp; AUTO-SCROLL SETTINGS</span>
        <div class="row-wrap">
          <button type="button" class="btn-solid" (click)="togglePlay()">
            {{ playing() ? '❚❚ Pause Scroll' : '▶ Play Auto-Scroll' }}
          </button>
          <button type="button" class="chip" (click)="dir.set(dir() === 1 ? -1 : 1)">
            Direction: {{ dir() === 1 ? 'Down ↓' : 'Up ↑' }}
          </button>
          <button type="button" class="chip" (click)="resetTop()">Top</button>
        </div>

        <label class="fld">
          <span>Speed: <b>{{ speed() }}x</b> (0.5x – 5x)</span>
          <input type="range" min="0.5" max="5" step="0.5" [value]="speed()" (input)="speed.set(+val($event))" />
        </label>

        <label class="fld">
          <span>Font Size: <b>{{ fontSize() }}px</b></span>
          <input type="range" min="13" max="22" step="1" [value]="fontSize()" (input)="fontSize.set(+val($event))" />
        </label>

        <label class="fld">
          <span>Edit Script Text *</span>
          <textarea rows="5" [value]="scriptText()" (input)="onScriptEdit($event)"></textarea>
        </label>

        @if (errMsg()) {
          <p class="err-box" role="alert">{{ errMsg() }}</p>
        }
      </div>

      <div class="phone-box">
        <div class="row-between">
          <span class="lbl" [class.scrolling]="playing()">
            {{ playing() ? '▶ AUTO-SCROLLING LIVE' : '❚❚ PAUSED' }}
          </span>
          <span class="lbl">{{ progress() }}%</span>
        </div>
        <div class="pbar"><i [style.width.%]="progress()"></i></div>
        <div #viewport class="viewport" [style.font-size.px]="fontSize()" (scroll)="syncProgress()">
          @for (line of paragraphs(); track $index) {
            <p>{{ line }}</p>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .read-grid { display: grid; grid-template-columns: 1fr; gap: 18px; align-items: start; }
      @media (min-width: 860px) { .read-grid { grid-template-columns: 0.95fr 1.05fr; } }
      .box, .phone-box { padding: 18px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); display: flex; flex-direction: column; gap: 12px; }
      .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .lbl.scrolling { animation: pulseSoft 1.2s ease-in-out infinite; }
      .row-wrap, .row-between { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
      .chip, .btn-solid { height: 36px; padding: 0 14px; border: 1px solid var(--rule-strong); border-radius: 8px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld textarea { padding: 10px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; }
      .pbar { height: 4px; background: var(--rule); border-radius: 99px; overflow: hidden; }
      .pbar i { display: block; height: 100%; background: var(--accent); }
      .viewport { height: clamp(220px, 42vh, 330px); overflow-y: auto; padding: 18px; background: var(--bg); border: 1px solid var(--rule-strong); border-radius: 10px; display: flex; flex-direction: column; gap: 14px; line-height: 1.65; color: var(--fg-soft); }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; background: var(--bg); animation: shakeX 0.3s ease; }
      @media (max-width: 480px) { .box, .phone-box, .viewport { padding: 12px; } }
    `,
  ],
})
export class AppReaderComponent implements OnDestroy {
  private readonly viewportRef = viewChild<ElementRef<HTMLDivElement>>('viewport');

  protected readonly playing = signal(false);
  protected readonly speed = signal(2);
  protected readonly dir = signal<1 | -1>(1);
  protected readonly fontSize = signal(15);
  protected readonly progress = signal(0);
  protected readonly errMsg = signal('');
  protected readonly scriptText = signal(
    'Welcome to the hands-free Auto Scroll presentation utility.\n\nInstead of swiping manually during talks or tutorials, press Play Auto-Scroll above.\n\nYou can adjust speed dynamically from 0.5x to 5x, flip direction, or edit this script text live.\n\nWhen reading reaches the end of the page, the loop wraps back to the top smoothly.',
  );

  protected readonly paragraphs = computed(() =>
    this.scriptText()
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  );

  private rafId: number | null = null;
  private accum = 0;

  constructor(private readonly ngZone: NgZone) {}

  ngOnDestroy(): void {
    this.stop();
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected onScriptEdit(e: Event): void {
    this.errMsg.set('');
    this.scriptText.set(this.val(e));
    if (!this.scriptText().trim()) {
      this.playing.set(false);
      this.stop();
    }
  }

  protected togglePlay(): void {
    this.errMsg.set('');
    if (!this.scriptText().trim()) {
      this.errMsg.set('Validation: Enter some script text before starting auto-scroll.');
      return;
    }
    const next = !this.playing();
    this.playing.set(next);
    if (next) this.start();
    else this.stop();
  }

  protected resetTop(): void {
    const el = this.viewportRef()?.nativeElement;
    if (el) {
      el.scrollTop = 0;
      this.syncProgress();
    }
  }

  protected syncProgress(): void {
    const el = this.viewportRef()?.nativeElement;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    this.progress.set(max > 0 ? Math.round((el.scrollTop / max) * 100) : 0);
  }

  private start(): void {
    this.stop();
    if (typeof requestAnimationFrame === 'undefined') return;
    this.ngZone.runOutsideAngular(() => {
      const step = () => {
        if (this.playing()) {
          const el = this.viewportRef()?.nativeElement;
          if (el) {
            this.accum += this.speed() * 0.4;
            if (this.accum >= 1) {
              const px = Math.floor(this.accum);
              this.accum -= px;
              el.scrollTop += px * this.dir();
              const max = el.scrollHeight - el.clientHeight;
              if (this.dir() === 1 && el.scrollTop >= max - 1) el.scrollTop = 0;
              if (this.dir() === -1 && el.scrollTop <= 0) el.scrollTop = max;
              this.ngZone.run(() => this.syncProgress());
            }
          }
        }
        this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    });
  }

  private stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
