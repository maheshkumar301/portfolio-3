import { AfterViewInit, Component, OnDestroy, inject, signal } from '@angular/core';
import { ContactComponent } from '../../components/contact/contact.component';
import { ExperienceComponent } from '../../components/experience/experience.component';
import { HeaderComponent } from '../../components/header/header.component';
import { HeroComponent } from '../../components/hero/hero.component';
import { ProjectsComponent } from '../../components/projects/projects.component';
import { SkillsComponent } from '../../components/skills/skills.component';
import { VideoStageComponent } from '../../components/video-stage/video-stage.component';
import { Workspace3dComponent } from '../../components/workspace-3d/workspace-3d.component';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-portfolio-home',
  imports: [
    VideoStageComponent,
    HeaderComponent,
    HeroComponent,
    Workspace3dComponent,
    ExperienceComponent,
    ProjectsComponent,
    SkillsComponent,
    ContactComponent,
  ],
  template: `
    <app-video-stage (readyChange)="stageReady.set($event)" />

    <app-header [theme]="themeSvc.theme()" (cycleTheme)="themeSvc.cycle()" />

    <main id="top">
      <div class="wrap">
        <app-hero [isReady]="stageReady()" />
        <app-workspace-3d [theme]="themeSvc.theme()" />
        <app-experience />
        <app-projects />
        <app-skills />
        <app-contact />

        <footer class="foot">
          <span>MAHESHKUMAR S · SOFTWARE ENGINEER · 3 YEARS EXPERIENCE</span>
          <span>08 PROJECTS · ANGULAR · REACT · FLUTTER · DJANGO · SQLITE · ELECTRON</span>
        </footer>
      </div>
    </main>
  `,
  styles: [
    `
      main {
        position: relative;
        z-index: 10;
        padding-top: 64px;
        width: 100%;
        overflow-x: hidden;
      }

      footer.foot {
        padding: 28px 0 max(28px, calc(env(safe-area-inset-bottom, 0px) + 18px));
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 12px;
        font-family: var(--mono);
        font-size: 11.5px;
        color: var(--fg-faint);
      }
    `,
  ],
})
export class PortfolioHomeComponent implements AfterViewInit, OnDestroy {
  protected readonly themeSvc = inject(ThemeService);
  protected readonly stageReady = signal(false);

  private observer: IntersectionObserver | null = null;

  ngAfterViewInit(): void {
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('is-in'));
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            this.observer?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 },
    );

    revealEls.forEach((el) => this.observer?.observe(el));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
