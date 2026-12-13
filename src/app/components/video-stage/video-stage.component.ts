import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { SCROLL_VIDEO_URL } from '../../data/portfolio.data';

interface SandGrain {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
}

@Component({
  selector: 'app-video-stage',
  template: `
    <div
      class="boot"
      [class.done]="bootDone()"
      (pointermove)="onBootMove($event)"
    >
      <div class="boot-wrap">
        <button
          type="button"
          class="hourglass-btn"
          aria-label="Flip hourglass"
          (click)="flipHourglass()"
        >
          <canvas #glassCanvas class="glass-canvas"></canvas>
        </button>

        <div class="boot-info">
          <p class="boot-kicker">Maheshkumar S</p>
          <p class="boot-pct">
            {{ loadPercent() < 100 ? 'LOADING' : 'READY' }} &middot; {{ displayPercent() }}%
          </p>
          <div class="bar"><i [style.transform]="'scaleX(' + displayFraction() + ')'"></i></div>
          <p class="boot-hint">{{ hintText() }}</p>
        </div>

        <button type="button" class="boot-enter" (click)="enterNow()">
          Enter Portfolio &rarr;
        </button>
      </div>
    </div>

    <div class="stage">
      <video #clip muted playsinline preload="auto" disablepictureinpicture></video>
      <div class="veil"></div>
      <div class="grain"></div>
    </div>

    <i class="meter" [style.transform]="'scaleX(' + scrollProgress() + ')'"></i>
  `,
  styles: [
    `
      .boot {
        position: fixed;
        inset: 0;
        z-index: 90;
        display: grid;
        place-items: center;
        padding: 24px;
        background: var(--bg);
        user-select: none;
        transition: opacity 0.65s var(--ease), visibility 0.65s;
      }

      .boot.done {
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
      }

      .boot-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 18px;
      }

      .hourglass-btn {
        width: 180px;
        height: 220px;
        display: grid;
        place-items: center;
        cursor: pointer;
        border-radius: 12px;
        transition: transform 0.25s var(--ease);
      }

      .hourglass-btn:hover {
        transform: scale(1.03);
      }

      .glass-canvas {
        width: 180px;
        height: 220px;
        display: block;
      }

      .boot-info {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }

      .boot-kicker {
        font-size: 20px;
        font-weight: 500;
        letter-spacing: -0.02em;
        color: var(--fg);
      }

      .boot-pct {
        font-family: var(--mono);
        font-size: 11.5px;
        letter-spacing: 0.08em;
        color: var(--fg-soft);
        font-variant-numeric: tabular-nums;
      }

      .bar {
        width: 170px;
        height: 2px;
        background: var(--rule);
        border-radius: 99px;
        overflow: hidden;
      }

      .bar i {
        display: block;
        height: 100%;
        width: 100%;
        background: var(--accent);
        transform: scaleX(0);
        transform-origin: 0 50%;
      }

      .boot-hint {
        font-family: var(--mono);
        font-size: 10.5px;
        letter-spacing: 0.05em;
        color: var(--fg-faint);
      }

      .boot-enter {
        margin-top: 4px;
        height: 38px;
        padding: 0 20px;
        border: 1px solid var(--rule-strong);
        border-radius: 999px;
        background: var(--bg-alt);
        color: var(--fg);
        font-size: 13px;
        font-weight: 500;
        transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
      }

      .boot-enter:hover {
        background: var(--fg);
        color: var(--bg);
        border-color: var(--fg);
      }

      .stage {
        position: fixed;
        inset: 0;
        z-index: 0;
        overflow: hidden;
        pointer-events: none;
        background: var(--bg);
      }

      .stage video {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 100%;
        height: 100%;
        transform: translate(-50%, -50%) scale(1.02);
        object-fit: cover;
        filter: contrast(1.04);
        mix-blend-mode: multiply;
        opacity: 0.78;
        will-change: transform;
      }

      :host-context(html[data-theme='charcoal']) .stage video {
        filter: grayscale(1) invert(0.93) contrast(1.2) brightness(0.94);
        mix-blend-mode: screen;
        opacity: 0.42;
      }

      .veil {
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          linear-gradient(to bottom, rgba(246, 244, 239, 0.58) 0%, rgba(246, 244, 239, 0.14) 24%, rgba(246, 244, 239, 0.14) 76%, rgba(246, 244, 239, 0.62) 100%),
          radial-gradient(100% 80% at 50% 48%, rgba(246, 244, 239, 0) 0%, rgba(246, 244, 239, 0.3) 100%),
          rgba(246, 244, 239, 0.16);
      }

      :host-context(html[data-theme='sage']) .veil {
        background:
          linear-gradient(to bottom, rgba(237, 241, 236, 0.62) 0%, rgba(237, 241, 236, 0.16) 24%, rgba(237, 241, 236, 0.16) 76%, rgba(237, 241, 236, 0.64) 100%),
          radial-gradient(100% 80% at 50% 48%, rgba(237, 241, 236, 0) 0%, rgba(237, 241, 236, 0.34) 100%),
          rgba(237, 241, 236, 0.18);
      }

      :host-context(html[data-theme='charcoal']) .veil {
        background:
          linear-gradient(to bottom, rgba(17, 17, 16, 0.68) 0%, rgba(17, 17, 16, 0.28) 26%, rgba(17, 17, 16, 0.28) 74%, rgba(17, 17, 16, 0.74) 100%),
          radial-gradient(100% 80% at 50% 48%, rgba(17, 17, 16, 0) 0%, rgba(17, 17, 16, 0.42) 100%);
      }

      .grain {
        position: absolute;
        inset: -50%;
        opacity: 0.11;
        mix-blend-mode: multiply;
        pointer-events: none;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/></filter><rect width='140' height='140' filter='url(%23n)' opacity='.5'/></svg>");
      }

      :host-context(html[data-theme='charcoal']) .grain {
        mix-blend-mode: overlay;
        opacity: 0.08;
      }

      .meter {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 60;
        height: 2px;
        width: 100%;
        transform: scaleX(0);
        transform-origin: 0 50%;
        background: var(--accent);
      }

      @media (prefers-reduced-motion: reduce) {
        .boot,
        .hourglass-btn {
          transition: none;
        }
      }
    `,
  ],
})
export class VideoStageComponent implements AfterViewInit, OnDestroy {
  private readonly clipRef = viewChild<ElementRef<HTMLVideoElement>>('clip');
  private readonly glassCanvasRef = viewChild<ElementRef<HTMLCanvasElement>>('glassCanvas');
  readonly readyChange = output<boolean>();

  protected readonly bootDone = signal(false);
  protected readonly loadFraction = signal(0);
  protected readonly loadPercent = signal(0);
  protected readonly displayFraction = signal(0);
  protected readonly displayPercent = signal(0);
  protected readonly scrollProgress = signal(0);
  protected readonly hintText = signal('Move cursor to tilt · Click glass to flip');

  private rafId: number | null = null;
  private glassRafId: number | null = null;
  private abortController: AbortController | null = null;
  private blobUrl: string | null = null;
  private duration = 0;
  private seekTo = 0;
  private seekAt = 0;
  private ready = false;
  private started = false;
  private attached = false;
  private videoReady = false;
  private readonly minBootMs = 3600;
  private readonly bootStartedAt = Date.now();
  private autoEnterTimer: ReturnType<typeof setTimeout> | null = null;
  private attachFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  // Hourglass physics state
  private grains: SandGrain[] = [];
  private sandFill = 0;
  private pourStart = Date.now();
  private pourDuration = 3400;
  private pointerTilt = 0;
  private currentTilt = 0;
  private flipAngle = 0;
  private flipTarget = 0;

  private readonly onScroll = () => this.readScroll();

  constructor(private readonly ngZone: NgZone) {}

  ngAfterViewInit(): void {
    const clip = this.clipRef()?.nativeElement;
    if (!clip) return;

    const unlock = () => {
      const p = clip.play();
      if (p && typeof p.then === 'function') {
        p.then(() => clip.pause()).catch(() => {});
      } else {
        clip.pause();
      }
    };

    ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, unlock, { once: true, passive: true });
    });

    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onScroll);

    this.readScroll();
    this.startHourglassLoop();
    this.preload(clip);

    this.ngZone.runOutsideAngular(() => {
      const tick = () => {
        if (this.ready && this.duration) {
          const gap = this.seekTo - this.seekAt;
          if (Math.abs(gap) > 0.0008) {
            this.seekAt += gap * 0.115;
            if (clip.readyState >= 2 && !clip.seeking) {
              try {
                clip.currentTime = this.seekAt;
              } catch {
                // Ignore transient seek guards before frame decode
              }
            }
          }
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    });
  }

  ngOnDestroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.glassRafId !== null) cancelAnimationFrame(this.glassRafId);
    if (this.autoEnterTimer !== null) clearTimeout(this.autoEnterTimer);
    if (this.attachFallbackTimer !== null) clearTimeout(this.attachFallbackTimer);
    this.abortController?.abort();
    if (this.blobUrl) URL.revokeObjectURL(this.blobUrl);
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onScroll);
  }

  protected onBootMove(e: PointerEvent): void {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerTilt = this.clamp(nx * 0.2, -0.22, 0.22);
  }

  protected flipHourglass(): void {
    this.flipTarget += Math.PI;
    this.sandFill = 0.04;
    this.pourStart = Date.now();
    this.pourDuration = 2400;
    this.grains = [];
    this.hintText.set('Hourglass flipped · Flowing grains reset');
    if (this.videoReady && !this.started) {
      this.scheduleAutoStart(2600);
    }
  }

  protected enterNow(): void {
    this.start();
  }

  private traceBulbPath(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = w / 2;
    const cy = h / 2;
    const topY = cy - 72;
    const botY = cy + 72;
    const bulbW = 46;
    const waistW = 4.5;

    ctx.beginPath();
    ctx.moveTo(cx - bulbW, topY);
    ctx.lineTo(cx + bulbW, topY);
    ctx.bezierCurveTo(cx + bulbW, cy - 28, cx + waistW, cy - 12, cx + waistW, cy);
    ctx.bezierCurveTo(cx + waistW, cy + 12, cx + bulbW, cy + 28, cx + bulbW, botY);
    ctx.lineTo(cx - bulbW, botY);
    ctx.bezierCurveTo(cx - bulbW, cy + 28, cx - waistW, cy + 12, cx - waistW, cy);
    ctx.bezierCurveTo(cx - waistW, cy - 12, cx - bulbW, cy - 28, cx - bulbW, topY);
    ctx.closePath();
  }

  private startHourglassLoop(): void {
    const canvas = this.glassCanvasRef()?.nativeElement;
    if (!canvas || typeof window === 'undefined') return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const w = 180;
    const h = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue('--accent').trim() || '#1d4ed8';
    const fg = styles.getPropertyValue('--fg').trim() || '#151513';
    const rule = styles.getPropertyValue('--rule-strong').trim() || '#c4bfb2';
    const cardBg = styles.getPropertyValue('--bg-alt').trim() || '#ece9e1';

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameTick = 0;

    const render = () => {
      if (this.bootDone() || !ctx) return;
      frameTick++;

      // Smoothly progress visual sand fill alongside network load (or complete on pourDuration)
      const elapsedFrac = this.clamp((Date.now() - this.pourStart) / this.pourDuration, 0, 1);
      const targetFill = Math.min(this.loadFraction() || elapsedFrac, elapsedFrac);
      this.sandFill += (targetFill - this.sandFill) * 0.085;
      if (this.loadFraction() >= 1 && elapsedFrac >= 0.98) {
        this.sandFill = Math.min(1, this.sandFill + 0.025);
      }

      if (frameTick % 3 === 0) {
        this.ngZone.run(() => {
          this.displayFraction.set(this.sandFill);
          this.displayPercent.set(Math.round(this.sandFill * 100));
        });
      }

      this.currentTilt += (this.pointerTilt - this.currentTilt) * 0.1;
      this.flipAngle += (this.flipTarget - this.flipAngle) * 0.12;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const topY = cy - 72;
      const botY = cy + 72;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.currentTilt + this.flipAngle);
      ctx.translate(-cx, -cy);

      // Subtle glass fill inside bulbs
      this.traceBulbPath(ctx, w, h);
      ctx.fillStyle = cardBg;
      ctx.globalAlpha = 0.55;
      ctx.fill();

      // Clip sand inside the glass silhouette
      ctx.save();
      this.traceBulbPath(ctx, w, h);
      ctx.clip();

      const fill = this.clamp(this.sandFill, 0, 1);
      const pouring = fill < 0.985 && Math.abs(this.flipTarget - this.flipAngle) < 0.2;

      // Upper bulb remaining sand
      if (fill < 0.99) {
        const upperHeight = (1 - fill) * 66;
        const sandTopY = cy - 6 - upperHeight;
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(cx - 52, sandTopY);
        ctx.quadraticCurveTo(cx, sandTopY + 9, cx + 52, sandTopY);
        ctx.lineTo(cx + 52, cy);
        ctx.lineTo(cx - 52, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Lower bulb accumulating sand cone
      if (fill > 0.01) {
        const moundH = fill * 64;
        const baseLevel = botY;
        const peakY = botY - moundH;
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.94;
        ctx.beginPath();
        ctx.moveTo(cx - 52, baseLevel);
        ctx.lineTo(cx - 52, baseLevel - moundH * 0.52);
        ctx.quadraticCurveTo(cx, peakY - 4, cx + 52, baseLevel - moundH * 0.52);
        ctx.lineTo(cx + 52, baseLevel);
        ctx.closePath();
        ctx.fill();
      }

      // Falling sand stream & sparkling micro-grains
      if (!reduced && pouring) {
        const streamBottom = botY - fill * 62;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - Math.sin(this.currentTilt) * 16, streamBottom);
        ctx.stroke();

        if (this.grains.length < 28) {
          this.grains.push({
            x: cx + (Math.random() - 0.5) * 3,
            y: cy + 2,
            vy: 1.5 + Math.random() * 1.4,
            vx: -Math.sin(this.currentTilt) * 0.45 + (Math.random() - 0.5) * 0.35,
            size: 1.1 + Math.random() * 1.2,
            alpha: 0.9,
          });
        }

        for (let i = this.grains.length - 1; i >= 0; i--) {
          const g = this.grains[i];
          g.x += g.vx;
          g.y += g.vy;
          g.vy += 0.14;
          ctx.fillStyle = accent;
          ctx.globalAlpha = g.alpha;
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
          ctx.fill();
          if (g.y >= streamBottom) {
            this.grains.splice(i, 1);
          }
        }
      }

      ctx.restore(); // end bulb clip

      // Glass outline & crisp specular highlight
      this.traceBulbPath(ctx, w, h);
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.75;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - 32, topY + 14);
      ctx.quadraticCurveTo(cx - 24, cy - 30, cx - 10, cy - 10);
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Side brass support pillars & top/bottom end-caps
      ctx.strokeStyle = rule;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.9;
      [-52, 52].forEach((offsetX) => {
        ctx.beginPath();
        ctx.moveTo(cx + offsetX, topY - 4);
        ctx.lineTo(cx + offsetX, botY + 4);
        ctx.stroke();
      });

      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.95;
      ctx.fillRect(cx - 58, topY - 8, 116, 8);
      ctx.fillRect(cx - 58, botY, 116, 8);

      ctx.restore();

      if (!reduced) {
        this.glassRafId = requestAnimationFrame(render);
      }
    };

    if (reduced) {
      render();
    } else {
      this.ngZone.runOutsideAngular(() => {
        this.glassRafId = requestAnimationFrame(render);
      });
    }
  }

  private clamp(v: number, a: number, b: number): number {
    return v < a ? a : v > b ? b : v;
  }

  private readScroll(): void {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? this.clamp(window.pageYOffset / max, 0, 1) : 0;
    this.scrollProgress.set(p);
    if (this.duration) {
      this.seekTo = p * this.duration;
    }
  }

  private setProgress(f: number): void {
    const c = this.clamp(f, 0, 1);
    this.loadFraction.set(c);
    this.loadPercent.set(Math.round(c * 100));
  }

  private scheduleAutoStart(minExtraMs = 0): void {
    if (this.started) return;
    this.videoReady = true;
    if (this.autoEnterTimer !== null) {
      clearTimeout(this.autoEnterTimer);
    }
    const remainingMin = Math.max(0, this.minBootMs - (Date.now() - this.bootStartedAt));
    const waitMs = Math.max(remainingMin, minExtraMs);
    this.autoEnterTimer = setTimeout(() => this.start(), waitMs);
  }

  private start(): void {
    if (this.started) return;
    this.started = true;
    if (this.glassRafId !== null) {
      cancelAnimationFrame(this.glassRafId);
      this.glassRafId = null;
    }
    if (this.autoEnterTimer !== null) {
      clearTimeout(this.autoEnterTimer);
      this.autoEnterTimer = null;
    }
    if (this.attachFallbackTimer !== null) {
      clearTimeout(this.attachFallbackTimer);
      this.attachFallbackTimer = null;
    }
    this.ready = true;
    this.bootDone.set(true);
    this.readyChange.emit(true);
    this.readScroll();
    this.seekAt = this.seekTo;
  }

  private attach(clip: HTMLVideoElement, src: string): void {
    if (this.attached) return;
    this.attached = true;

    clip.addEventListener('loadedmetadata', () => {
      this.duration = clip.duration || 0;
      clip.pause();
      this.readScroll();
      this.seekAt = this.seekTo;
      try {
        clip.currentTime = this.seekAt;
      } catch {
        // Ignore initial seek errors on unbuffered streams
      }
    });
    clip.addEventListener('loadeddata', () => this.scheduleAutoStart());
    clip.addEventListener('canplaythrough', () => this.scheduleAutoStart());
    clip.addEventListener('error', () => this.scheduleAutoStart());

    clip.src = src;
    clip.load();
    this.attachFallbackTimer = setTimeout(() => this.scheduleAutoStart(), 12000);
  }

  private preload(clip: HTMLVideoElement): void {
    this.abortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const bail = setTimeout(() => {
      if (!this.attached) {
        this.abortController?.abort();
        this.setProgress(1);
        this.attach(clip, SCROLL_VIDEO_URL);
      }
    }, 15000);

    fetch(SCROLL_VIDEO_URL, this.abortController ? { signal: this.abortController.signal } : {})
      .then((res) => {
        if (!res.ok || !res.body) throw new Error('Stream unavailable');
        const total = Number(res.headers.get('content-length')) || 0;
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let got = 0;

        const pump = (): Promise<Blob> =>
          reader.read().then((r) => {
            if (r.done) return new Blob(chunks, { type: 'video/mp4' });
            if (r.value) {
              chunks.push(r.value);
              got += r.value.byteLength;
              this.setProgress(total ? got / total : Math.min(got / 11e6, 0.95));
            }
            return pump();
          });

        return pump();
      })
      .then((blob) => {
        clearTimeout(bail);
        this.setProgress(1);
        this.blobUrl = URL.createObjectURL(blob);
        this.attach(clip, this.blobUrl);
      })
      .catch(() => {
        clearTimeout(bail);
        this.setProgress(1);
        this.attach(clip, SCROLL_VIDEO_URL);
      });
  }
}
