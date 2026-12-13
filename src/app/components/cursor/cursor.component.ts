import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-cursor',
  template: `
    @if (enabled()) {
      <div
        class="ed-cursor"
        [class.is-visible]="visible()"
        [class.is-hover]="hovering()"
        [class.is-down]="pressed()"
        aria-hidden="true"
      >
        <div class="ed-reticle" #reticle>
          <span class="cross-h"></span>
          <span class="cross-v"></span>
          <span class="core"></span>
        </div>

        <div class="ed-brackets" #brackets>
          <i class="tl"></i>
          <i class="tr"></i>
          <i class="bl"></i>
          <i class="br"></i>
          @if (label()) {
            <span class="ed-tag">{{ label() }}</span>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ed-cursor {
        position: fixed;
        inset: 0;
        z-index: 9999;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease;
      }

      .ed-cursor.is-visible {
        opacity: 1;
      }

      .ed-reticle,
      .ed-brackets {
        position: fixed;
        top: 0;
        left: 0;
        pointer-events: none;
        will-change: transform;
      }

      /* 1:1 instant crosshair reticle (0ms lag) */
      .ed-reticle {
        width: 18px;
        height: 18px;
        margin: -9px 0 0 -9px;
      }

      .cross-h,
      .cross-v {
        position: absolute;
        background: var(--fg);
        transition: transform 0.18s var(--ease), background 0.18s ease, opacity 0.18s ease;
      }

      .cross-h {
        top: 50%;
        left: 0;
        width: 18px;
        height: 1px;
        margin-top: -0.5px;
      }

      .cross-v {
        left: 50%;
        top: 0;
        width: 1px;
        height: 18px;
        margin-left: -0.5px;
      }

      .core {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 5px;
        height: 5px;
        margin: -2.5px 0 0 -2.5px;
        background: var(--accent);
        transform: rotate(45deg);
        transition: transform 0.18s var(--ease);
      }

      .ed-cursor.is-hover .cross-h,
      .ed-cursor.is-hover .cross-v {
        background: var(--accent);
        opacity: 0.45;
      }

      .ed-cursor.is-hover .core {
        transform: rotate(45deg) scale(1.35);
      }

      .ed-cursor.is-down .core {
        transform: rotate(45deg) scale(0.75);
      }

      /* Snappy trailing 4-corner viewfinder brackets */
      .ed-brackets {
        width: 34px;
        height: 34px;
        margin: -17px 0 0 -17px;
        transition: width 0.22s var(--ease), height 0.22s var(--ease), margin 0.22s var(--ease);
      }

      .ed-cursor.is-hover .ed-brackets {
        width: 46px;
        height: 46px;
        margin: -23px 0 0 -23px;
      }

      .ed-cursor.is-down .ed-brackets {
        width: 28px;
        height: 28px;
        margin: -14px 0 0 -14px;
      }

      .ed-brackets i {
        position: absolute;
        width: 7px;
        height: 7px;
        border-color: var(--fg);
        border-style: solid;
        border-width: 0;
        opacity: 0.58;
        transition: border-color 0.2s ease, opacity 0.2s ease;
      }

      .ed-cursor.is-hover .ed-brackets i {
        border-color: var(--accent);
        opacity: 1;
      }

      .ed-brackets .tl {
        top: 0;
        left: 0;
        border-top-width: 1.5px;
        border-left-width: 1.5px;
      }

      .ed-brackets .tr {
        top: 0;
        right: 0;
        border-top-width: 1.5px;
        border-right-width: 1.5px;
      }

      .ed-brackets .bl {
        bottom: 0;
        left: 0;
        border-bottom-width: 1.5px;
        border-left-width: 1.5px;
      }

      .ed-brackets .br {
        bottom: 0;
        right: 0;
        border-bottom-width: 1.5px;
        border-right-width: 1.5px;
      }

      .ed-tag {
        position: absolute;
        left: calc(100% + 10px);
        top: 50%;
        transform: translateY(-50%);
        font-family: var(--mono);
        font-size: 10px;
        font-weight: 500;
        letter-spacing: 0.08em;
        color: var(--bg);
        background: var(--fg);
        padding: 2px 6px;
        border-radius: 2px;
        white-space: nowrap;
      }
    `,
  ],
})
export class CursorComponent implements AfterViewInit, OnDestroy {
  private readonly reticleRef = viewChild<ElementRef<HTMLElement>>('reticle');
  private readonly bracketsRef = viewChild<ElementRef<HTMLElement>>('brackets');

  protected readonly enabled = signal(false);
  protected readonly visible = signal(false);
  protected readonly hovering = signal(false);
  protected readonly pressed = signal(false);
  protected readonly label = signal('');

  private rafId: number | null = null;
  private tx = -100;
  private ty = -100;
  private bx = -100;
  private by = -100;

  private readonly onMove = (e: PointerEvent) => {
    this.tx = e.clientX;
    this.ty = e.clientY;
    const reticle = this.reticleRef()?.nativeElement;
    if (reticle) {
      reticle.style.transform = `translate3d(${this.tx}px, ${this.ty}px, 0)`;
    }
    if (!this.visible()) {
      this.bx = this.tx;
      this.by = this.ty;
      this.visible.set(true);
    }
  };

  private readonly onOver = (e: PointerEvent) => {
    const target = (e.target as HTMLElement | null)?.closest('a, button');
    if (target) {
      this.hovering.set(true);
      this.label.set(this.resolveTag(target as HTMLElement));
    }
  };

  private readonly onOut = (e: PointerEvent) => {
    const target = (e.target as HTMLElement | null)?.closest('a, button');
    const related = (e.relatedTarget as HTMLElement | null)?.closest('a, button');
    if (target && !related) {
      this.hovering.set(false);
      this.label.set('');
    }
  };

  private readonly onDown = () => this.pressed.set(true);
  private readonly onUp = () => this.pressed.set(false);
  private readonly onLeave = () => this.visible.set(false);

  constructor(private readonly ngZone: NgZone) {}

  ngAfterViewInit(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    this.enabled.set(true);
    document.documentElement.classList.add('has-ed-cursor');

    window.addEventListener('pointermove', this.onMove, { passive: true });
    document.addEventListener('pointerover', this.onOver, { passive: true });
    document.addEventListener('pointerout', this.onOut, { passive: true });
    window.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('pointerup', this.onUp, { passive: true });
    document.addEventListener('mouseleave', this.onLeave, { passive: true });

    this.ngZone.runOutsideAngular(() => {
      const tick = () => {
        this.bx += (this.tx - this.bx) * 0.28;
        this.by += (this.ty - this.by) * 0.28;
        const brackets = this.bracketsRef()?.nativeElement;
        if (brackets) {
          brackets.style.transform = `translate3d(${this.bx.toFixed(1)}px, ${this.by.toFixed(1)}px, 0)`;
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
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('has-ed-cursor');
      document.removeEventListener('pointerover', this.onOver);
      document.removeEventListener('pointerout', this.onOut);
      document.removeEventListener('mouseleave', this.onLeave);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this.onMove);
      window.removeEventListener('pointerdown', this.onDown);
      window.removeEventListener('pointerup', this.onUp);
    }
  }

  private resolveTag(el: HTMLElement): string {
    if (el.hasAttribute('download')) return 'PDF';
    if (el.id === 'theme-btn') return 'THEME';
    if (el.getAttribute('data-filter')) return 'FILTER';
    const href = el.getAttribute('href') || '';
    if (href.startsWith('mailto:')) return 'EMAIL';
    if (href.startsWith('tel:')) return 'CALL';
    if (href.startsWith('http')) return 'LINK';
    if (el.tagName === 'BUTTON') return 'ACT';
    return 'VIEW';
  }
}
