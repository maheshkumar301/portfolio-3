import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { PROJECTS_LIST } from '../../data/portfolio.data';
import { PROJECT_DEMO_META } from '../../data/project-demos.data';
import { ThemeService } from '../../services/theme.service';
import { AppFinezoComponent } from './apps/app-finezo.component';
import { AppLogisticsComponent } from './apps/app-logistics.component';
import { AppMedicalComponent } from './apps/app-medical.component';
import { AppPosComponent } from './apps/app-pos.component';
import { AppReaderComponent } from './apps/app-reader.component';
import { AppResumeStudioComponent } from './apps/app-resume-studio.component';
import { AppSportsComponent } from './apps/app-sports.component';
import { AppVaultComponent } from './apps/app-vault.component';

@Component({
  selector: 'app-demo-shell',
  imports: [
    RouterLink,
    AppMedicalComponent,
    AppPosComponent,
    AppLogisticsComponent,
    AppSportsComponent,
    AppResumeStudioComponent,
    AppVaultComponent,
    AppReaderComponent,
    AppFinezoComponent,
  ],
  template: `
    <div class="app-page">
      <header class="app-top">
        <div class="top-left">
          <a class="back-link" routerLink="/">&larr; Portfolio</a>
          <span class="app-badge">{{ project().index }} / 08</span>
          <strong class="app-title">{{ project().title }}</strong>
        </div>

        <div class="top-right">
          <nav class="app-switcher" aria-label="Switch demo app">
            @for (p of allProjects; track p.index) {
              <button
                type="button"
                class="sw-btn"
                [attr.title]="p.title"
                [class.on]="p.index === activeId()"
                (click)="goTo(p.index)"
              >
                {{ p.index }}
              </button>
            }
          </nav>
          <button type="button" class="theme-btn" (click)="themeSvc.cycle()">
            Theme: {{ themeSvc.theme() }}
          </button>
        </div>
      </header>

      <main class="app-main">
        <section class="story-strip">
          <div class="story-copy">
            <span class="lbl">INTERACTIVE WALKTHROUGH &middot; {{ project().stack }}</span>
            <p class="story-desc">{{ meta().kidSummary }}</p>
            <span class="try-hint">TRY THIS: {{ meta().tryPrompt }}</span>
          </div>
          <button type="button" class="arch-toggle" (click)="showArch.set(!showArch())">
            {{ showArch() ? 'Hide Architecture' : 'View System Flow' }}
          </button>
        </section>

        @if (showArch()) {
          <section class="arch-panel">
            @for (node of meta().nodes; track node.id) {
              <div class="arch-card">
                <span class="lbl">{{ node.layer }}</span>
                <strong>{{ node.title }}</strong>
                <p class="muted">{{ node.summary }}</p>
                <pre class="code">{{ node.payload }}</pre>
              </div>
            }
          </section>
        }

        <section class="workspace-body">
          @switch (activeId()) {
            @case ('01') { <app-live-medical /> }
            @case ('02') { <app-live-pos /> }
            @case ('03') { <app-live-logistics /> }
            @case ('04') { <app-live-sports /> }
            @case ('05') { <app-live-resume-studio /> }
            @case ('06') { <app-live-vault /> }
            @case ('07') { <app-live-reader /> }
            @case ('08') { <app-live-finezo /> }
          }
        </section>

        <footer class="demo-foot">
          <span>Interactive concept demo using sample data.</span>
          <div class="foot-nav">
            <button type="button" class="arch-toggle" (click)="stepDemo(-1)">&larr; Prev</button>
            <button type="button" class="arch-toggle" (click)="stepDemo(1)">Next &rarr;</button>
          </div>
        </footer>
      </main>
    </div>
  `,
  styles: [
    `
      .app-page { min-height: 100vh; background: var(--bg); color: var(--fg); display: flex; flex-direction: column; }
      .app-top { position: sticky; top: 0; z-index: 40; display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; padding: 12px clamp(16px, 4vw, 36px); background: color-mix(in srgb, var(--bg) 90%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--rule-strong); }
      .top-left, .top-right, .app-switcher { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .back-link, .theme-btn, .arch-toggle { height: 34px; padding: 0 14px; display: inline-flex; align-items: center; border: 1px solid var(--rule-strong); border-radius: 99px; font-family: var(--mono); font-size: 11px; background: var(--bg-alt); color: var(--fg); transition: border-color 0.2s ease, transform 0.2s ease; }
      .back-link:hover, .theme-btn:hover, .arch-toggle:hover { border-color: var(--accent); color: var(--accent); transform: translateY(-1px); }
      .app-badge { font-family: var(--mono); font-size: 11px; padding: 4px 10px; border-radius: 99px; background: var(--accent); color: #fff; }
      .app-title { font-size: 16px; font-weight: 500; letter-spacing: -0.01em; }
      .sw-btn { width: 30px; height: 30px; border: 1px solid var(--rule-strong); border-radius: 99px; font-family: var(--mono); font-size: 11px; color: var(--fg-soft); transition: all 0.2s ease; }
      .sw-btn:hover { border-color: var(--accent); color: var(--fg); }
      .sw-btn.on { background: var(--fg); color: var(--bg); border-color: var(--fg); transform: scale(1.06); }
      .app-main { width: min(1180px, 100%); margin: 0 auto; padding: 24px clamp(16px, 4vw, 36px) 48px; display: flex; flex-direction: column; gap: 20px; animation: popIn 0.35s var(--ease); }
      .story-strip { padding: 18px 20px; background: linear-gradient(135deg, var(--bg-alt), color-mix(in srgb, var(--accent) 7%, var(--bg))); border: 1px solid var(--rule-strong); border-left: 4px solid var(--accent); border-radius: 10px; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04); display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
      .story-copy { display: flex; flex-direction: column; gap: 6px; max-width: 78ch; }
      .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); display: inline-flex; align-items: center; gap: 7px; }
      .story-desc { font-size: 15.5px; color: var(--fg); line-height: 1.5; }
      .try-hint { font-family: var(--mono); font-size: 11.5px; color: var(--accent); font-weight: 500; }
      .arch-panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 12px; animation: popIn 0.3s var(--ease); }
      @media (max-width: 680px) {
        .app-top { position: static; padding: 10px 14px; gap: 10px; }
        .top-right { width: 100%; justify-content: space-between; }
        .app-switcher { flex-wrap: nowrap; overflow-x: auto; max-width: 100%; gap: 6px; padding-bottom: 2px; }
        .sw-btn { flex-shrink: 0; width: 28px; height: 28px; }
        .back-link, .theme-btn, .arch-toggle { height: 30px; padding: 0 10px; font-size: 10.5px; }
        .app-main { padding: 16px 14px 36px; gap: 14px; }
        .story-strip { padding: 14px; }
      }
      .arch-card { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; display: flex; flex-direction: column; gap: 6px; }
      .muted { font-size: 12.5px; color: var(--fg-soft); }
      .code { padding: 8px; font-family: var(--mono); font-size: 10.5px; background: var(--bg); border: 1px solid var(--rule); border-radius: 6px; white-space: pre-wrap; }
      .demo-foot { padding-top: 14px; border-top: 1px solid var(--rule); font-family: var(--mono); font-size: 11px; color: var(--fg-faint); display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
      .foot-nav { display: flex; gap: 8px; }
    `,
  ],
})
export class DemoShellComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly themeSvc = inject(ThemeService);

  protected readonly allProjects = PROJECTS_LIST;
  protected readonly activeId = signal('04');
  protected readonly showArch = signal(false);

  protected readonly project = computed(
    () => PROJECTS_LIST.find((p) => p.index === this.activeId()) ?? PROJECTS_LIST[0],
  );
  protected readonly meta = computed(
    () => PROJECT_DEMO_META[this.activeId()] ?? PROJECT_DEMO_META['01'],
  );

  private sub: Subscription | null = null;

  ngOnInit(): void {
    this.sub = this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '01';
      const valid = PROJECTS_LIST.some((p) => p.index === id) ? id : '01';
      this.activeId.set(valid);
      this.showArch.set(false);
      if (typeof window !== 'undefined') window.scrollTo(0, 0);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  protected goTo(id: string): void {
    this.router.navigate(['/demo', id]);
  }

  protected stepDemo(delta: number): void {
    const idx = PROJECTS_LIST.findIndex((p) => p.index === this.activeId());
    const next = (idx + delta + PROJECTS_LIST.length) % PROJECTS_LIST.length;
    this.goTo(PROJECTS_LIST[next].index);
  }
}
