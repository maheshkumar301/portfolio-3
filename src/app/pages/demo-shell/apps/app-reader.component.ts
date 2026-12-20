import { Component, ElementRef, NgZone, OnDestroy, computed, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-live-reader',
  template: `
    <div class="read-grid">
      <div class="box" [class.ghost]="playing()">
        <span class="lbl">READING CONTROLS</span>
        <div class="row-wrap">
          <button type="button" class="btn-solid" (click)="togglePlay()">
            {{ playing() ? 'Pause Scroll' : 'Start Auto-Scroll' }}
          </button>
          <button type="button" class="chip" (click)="dir.set(dir() === 1 ? -1 : 1)">
            {{ dir() === 1 ? 'Down' : 'Up' }}
          </button>
          <button type="button" class="chip" [class.on]="mirrored()" (click)="mirrored.set(!mirrored())">
            Mirror Text
          </button>
          <button type="button" class="chip" (click)="resetTop()">Top</button>
        </div>

        <label class="fld">
          <span>Scroll Speed: <b class="num">{{ speed() }}x</b></span>
          <input type="range" min="0.5" max="5" step="0.5" [value]="speed()" (input)="speed.set(+val($event))" />
        </label>

        <label class="fld">
          <span>Text Size: <b class="num">{{ fontSize() }}px</b></span>
          <input type="range" min="14" max="24" step="1" [value]="fontSize()" (input)="fontSize.set(+val($event))" />
        </label>

        <label class="fld">
          <span>Script Text *</span>
          <textarea rows="5" [value]="scriptText()" (input)="onScriptEdit($event)"></textarea>
        </label>

        @if (errMsg()) { <p class="err-box" role="alert">{{ errMsg() }}</p> }
      </div>

      <div class="prompter-stage">
        <div class="row-between">
          <span class="lbl">{{ playing() ? 'AUTO-SCROLLING' : 'PAUSED' }}</span>
          <span class="lbl num">{{ progress() }}% · {{ wpmEstimate() }} words/min</span>
        </div>

        <div class="pbar"><i [style.width.%]="progress()"></i></div>

        <div class="stage-frame">
          <div class="focus-band" aria-hidden="true"></div>
          <div #viewport class="viewport" [class.mirrored]="mirrored()" [style.font-size.px]="fontSize()" (scroll)="syncProgress()">
            @for (line of paragraphs(); track $index; let idx = $index) {
              <p [class.lit]="idx === activePara()">{{ line }}</p>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .read-grid { display: grid; grid-template-columns: 1fr; gap: 18px; align-items: start; }
      @media (min-width: 860px) { .read-grid { grid-template-columns: 0.92fr 1.08fr; } }
      .box, .prompter-stage { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; display: flex; flex-direction: column; gap: 12px; transition: opacity 0.3s ease; }
      .box.ghost { opacity: 0.72; }
      .box.ghost:hover, .box.ghost:focus-within { opacity: 1; }
      .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .row-wrap, .row-between { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
      .chip, .btn-solid { height: 34px; padding: 0 12px; border: 1px solid var(--rule-strong); border-radius: 4px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld textarea { padding: 10px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; }
      .pbar { height: 4px; background: var(--rule); border-radius: 99px; overflow: hidden; }
      .pbar i { display: block; height: 100%; background: var(--accent); }
      .stage-frame { position: relative; border-radius: 4px; border: 1px solid var(--rule-strong); background: var(--bg); overflow: hidden; }
      .focus-band { position: absolute; top: 36%; left: 0; right: 0; height: 52px; border-top: 1px solid var(--accent); border-bottom: 1px solid var(--accent); background: color-mix(in srgb, var(--accent) 8%, transparent); pointer-events: none; }
      .viewport { height: clamp(230px, 42vh, 330px); overflow-y: auto; padding: 24px 20px; display: flex; flex-direction: column; gap: 16px; line-height: 1.65; color: var(--fg-faint); }
      .viewport.mirrored { transform: scaleX(-1); }
      .viewport p.lit { color: var(--fg); font-weight: 500; }
      @media (max-width: 480px) { .box, .prompter-stage { padding: 12px; } .viewport { padding: 18px 14px; } }
    `,
  ],
})
export class AppReaderComponent implements OnDestroy {
  private readonly viewportRef = viewChild<ElementRef<HTMLDivElement>>('viewport');

  protected readonly playing = signal(false);
  protected readonly mirrored = signal(false);
  protected readonly speed = signal(2);
  protected readonly dir = signal<1 | -1>(1);
  protected readonly fontSize = signal(17);
  protected readonly progress = signal(0);
  protected readonly errMsg = signal('');
  protected readonly scriptText = signal(
    'Welcome to the hands-free presentation reader.\n\nPress Start Auto-Scroll to move text smoothly down the page while keeping your eyes steady inside the highlighted reading guide.\n\nChange the scroll speed anytime, turn on Mirror Text for glass camera rigs, or edit this script live.\n\nWhen reading reaches the bottom, scrolling returns smoothly to the top.',
  );

  protected readonly paragraphs = computed(() =>
    this.scriptText().split('\n').map((s) => s.trim()).filter(Boolean),
  );
  protected readonly activePara = computed(() => {
    const count = this.paragraphs().length;
    if (!count) return 0;
    return Math.min(count - 1, Math.floor((this.progress() / 100) * count));
  });
  protected readonly wpmEstimate = computed(() => Math.round(this.speed() * 65));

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
      this.errMsg.set('Write some script text before starting.');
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
