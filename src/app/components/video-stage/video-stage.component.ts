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

@Component({
  selector: 'app-video-stage',
  template: `
    <div class="boot" [class.done]="bootDone()">
      <div class="bar"><i [style.transform]="'scaleX(' + loadFraction() + ')'"></i></div>
      <p>LOADING {{ loadPercent() }}%</p>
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
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        background: var(--bg);
        transition: opacity 0.55s var(--ease), visibility 0.55s;
      }

      .boot.done {
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
      }

      .boot p {
        font-family: var(--mono);
        font-size: 11.5px;
        letter-spacing: 0.1em;
        color: var(--fg-faint);
      }

      .bar {
        width: 140px;
        height: 1px;
        background: var(--rule);
        overflow: hidden;
      }

      .bar i {
        display: block;
        height: 100%;
        width: 100%;
        background: var(--fg);
        transform: scaleX(0);
        transform-origin: 0 50%;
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
          linear-gradient(
            to bottom,
            rgba(246, 244, 239, 0.58) 0%,
            rgba(246, 244, 239, 0.14) 24%,
            rgba(246, 244, 239, 0.14) 76%,
            rgba(246, 244, 239, 0.62) 100%
          ),
          radial-gradient(100% 80% at 50% 48%, rgba(246, 244, 239, 0) 0%, rgba(246, 244, 239, 0.3) 100%),
          rgba(246, 244, 239, 0.16);
      }

      :host-context(html[data-theme='sage']) .veil {
        background:
          linear-gradient(
            to bottom,
            rgba(237, 241, 236, 0.62) 0%,
            rgba(237, 241, 236, 0.16) 24%,
            rgba(237, 241, 236, 0.16) 76%,
            rgba(237, 241, 236, 0.64) 100%
          ),
          radial-gradient(100% 80% at 50% 48%, rgba(237, 241, 236, 0) 0%, rgba(237, 241, 236, 0.34) 100%),
          rgba(237, 241, 236, 0.18);
      }

      :host-context(html[data-theme='charcoal']) .veil {
        background:
          linear-gradient(
            to bottom,
            rgba(17, 17, 16, 0.68) 0%,
            rgba(17, 17, 16, 0.28) 26%,
            rgba(17, 17, 16, 0.28) 74%,
            rgba(17, 17, 16, 0.74) 100%
          ),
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
        .boot {
          transition: none;
        }
      }
    `,
  ],
})
export class VideoStageComponent implements AfterViewInit, OnDestroy {
  private readonly clipRef = viewChild<ElementRef<HTMLVideoElement>>('clip');
  readonly readyChange = output<boolean>();

  protected readonly bootDone = signal(false);
  protected readonly loadFraction = signal(0);
  protected readonly loadPercent = signal(0);
  protected readonly scrollProgress = signal(0);

  private rafId: number | null = null;
  private abortController: AbortController | null = null;
  private blobUrl: string | null = null;
  private duration = 0;
  private seekTo = 0;
  private seekAt = 0;
  private ready = false;
  private started = false;
  private attached = false;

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
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    if (this.abortController) {
      this.abortController.abort();
    }
    if (this.blobUrl) {
      URL.revokeObjectURL(this.blobUrl);
    }
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onScroll);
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

  private start(): void {
    if (this.started) return;
    this.started = true;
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
    clip.addEventListener('loadeddata', () => this.start());
    clip.addEventListener('canplaythrough', () => this.start());
    clip.addEventListener('error', () => this.start());

    clip.src = src;
    clip.load();
    setTimeout(() => this.start(), 12000);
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
