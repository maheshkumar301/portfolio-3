import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  effect,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { ThemeMode } from '../../data/portfolio.data';
import type { DeskSceneHandle } from '../video-stage/desk-scene';

@Component({
  selector: 'app-workspace-3d',
  template: `
    <section class="section" id="workspace" aria-labelledby="workspace-heading">
      <div class="section-head" data-reveal>
        <div>
          <span class="kicker">Interactive · 3D Studio</span>
          <h2 id="workspace-heading">Developer Workstation</h2>
        </div>
        <div class="head-controls">
          <button type="button" class="ctrl-btn" (click)="toggleLamp()">
            Lamp: {{ lampOn() ? 'On' : 'Off' }}
          </button>
          <button type="button" class="ctrl-btn" (click)="resetView()">
            Reset Angle
          </button>
        </div>
      </div>

      <div class="studio-card" data-reveal>
        <div class="studio-bar">
          <span class="studio-status">{{ statusLine() }}</span>
          <span class="studio-hint">DRAG TO ORBIT 360&deg; &middot; CLICK DEVELOPER, LAMP OR SCREEN</span>
        </div>

        <div
          class="canvas-frame"
          [class.is-dragging]="dragging()"
          role="img"
          aria-label="Interactive 3D developer seated at studio desk with dual screens, mechanical keyboard, coffee mug, and desk lamp"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)"
        >
          <canvas #stageCanvas class="desk-canvas"></canvas>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .head-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .ctrl-btn {
        height: 36px;
        padding: 0 14px;
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        background: var(--bg-alt);
        font-family: var(--mono);
        font-size: 11.5px;
        letter-spacing: 0.04em;
        color: var(--fg-soft);
        transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
      }

      .ctrl-btn:hover {
        color: var(--fg);
        border-color: var(--fg);
      }

      .studio-card {
        border: 1px solid var(--rule);
        border-radius: 4px;
        background: var(--bg-alt);
        overflow: hidden;
      }

      .studio-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 10px 16px;
        border-bottom: 1px solid var(--rule);
        font-family: var(--mono);
        font-size: 11px;
        letter-spacing: 0.05em;
        color: var(--fg-faint);
      }

      .studio-status {
        color: var(--fg-soft);
      }

      .canvas-frame {
        position: relative;
        width: 100%;
        height: clamp(320px, 54vh, 500px);
        touch-action: none;
        user-select: none;
        cursor: grab;
      }

      .canvas-frame.is-dragging {
        cursor: grabbing;
      }

      .desk-canvas {
        width: 100%;
        height: 100%;
        display: block;
      }

      @media (max-width: 680px) {
        .studio-hint {
          display: none;
        }
      }
    `,
  ],
})
export class Workspace3dComponent implements AfterViewInit, OnDestroy {
  readonly theme = input<ThemeMode>('paper');
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('stageCanvas');

  protected readonly dragging = signal(false);
  protected readonly lampOn = signal(true);
  protected readonly statusLine = signal('Developer online · Live Python & TypeScript studio');

  private sceneHandle: DeskSceneHandle | null = null;
  private mounted = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;

  constructor(private readonly ngZone: NgZone) {
    effect(() => {
      const currentTheme = this.theme();
      if (!this.mounted) return;
      queueMicrotask(() => this.mountScene(currentTheme));
    });
  }

  ngAfterViewInit(): void {
    this.mounted = true;
    this.mountScene(this.theme());
  }

  ngOnDestroy(): void {
    this.mounted = false;
    this.sceneHandle?.dispose();
    this.sceneHandle = null;
  }

  protected onPointerDown(e: PointerEvent): void {
    this.dragging.set(true);
    this.sceneHandle?.setDragging(true);
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  protected onPointerMove(e: PointerEvent): void {
    const el = e.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    this.sceneHandle?.setPointer(nx, ny);

    if (!this.dragging()) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
    this.sceneHandle?.orbitBy(dx, dy);
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
  }

  protected onPointerUp(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    this.sceneHandle?.setDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }

    if (!this.dragMoved) {
      this.sceneHandle?.handleClick(e.clientX, e.clientY);
    }
  }

  protected toggleLamp(): void {
    this.sceneHandle?.toggleLamp();
  }

  protected resetView(): void {
    this.sceneHandle?.resetView();
  }

  private async mountScene(themeMode: ThemeMode): Promise<void> {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || typeof window === 'undefined') return;

    this.sceneHandle?.dispose();
    this.sceneHandle = null;

    try {
      const { createDeskScene } = await import('../video-stage/desk-scene');
      if (!this.mounted) return;

      const rootStyle = getComputedStyle(document.documentElement);
      const accentCss = rootStyle.getPropertyValue('--accent').trim() || '#1d4ed8';
      const isDark = themeMode === 'charcoal';

      this.ngZone.runOutsideAngular(() => {
        this.sceneHandle = createDeskScene({
          canvas,
          accentCss,
          isDark,
          onStatus: (msg) => this.ngZone.run(() => this.statusLine.set(msg)),
          onLampChange: (on) => this.ngZone.run(() => this.lampOn.set(on)),
        });
      });
    } catch {
      // Fallback safely when WebGL is unavailable (e.g., headless jsdom tests)
    }
  }
}
