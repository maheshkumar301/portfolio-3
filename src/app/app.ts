import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { ContactComponent } from './components/contact/contact.component';
import { CursorComponent } from './components/cursor/cursor.component';
import { ExperienceComponent } from './components/experience/experience.component';
import { HeaderComponent } from './components/header/header.component';
import { HeroComponent } from './components/hero/hero.component';
import { ProjectsComponent } from './components/projects/projects.component';
import { SkillsComponent } from './components/skills/skills.component';
import { ResumeModalComponent } from './components/resume-modal/resume-modal.component';
import { VideoStageComponent } from './components/video-stage/video-stage.component';
import { Workspace3dComponent } from './components/workspace-3d/workspace-3d.component';
import { ThemeMode } from './data/portfolio.data';

const THEME_ORDER: ThemeMode[] = ['paper', 'sage', 'charcoal'];

@Component({
  selector: 'app-root',
  imports: [
    CursorComponent,
    ResumeModalComponent,
    VideoStageComponent,
    HeaderComponent,
    HeroComponent,
    Workspace3dComponent,
    ExperienceComponent,
    ProjectsComponent,
    SkillsComponent,
    ContactComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements AfterViewInit, OnDestroy {
  protected readonly theme = signal<ThemeMode>('paper');
  protected readonly stageReady = signal(false);

  private themeIdx = 0;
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

  protected cycleTheme(): void {
    this.themeIdx = (this.themeIdx + 1) % THEME_ORDER.length;
    const next = THEME_ORDER[this.themeIdx];
    this.theme.set(next);

    if (next === 'paper') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', next);
    }
  }
}
