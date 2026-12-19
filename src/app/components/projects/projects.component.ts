import { Component, computed, signal } from '@angular/core';
import {
  PROJECT_FILTERS,
  PROJECTS_LIST,
  ProjectCategory,
} from '../../data/portfolio.data';
import { ProjectDemoComponent } from '../project-demo/project-demo.component';

@Component({
  selector: 'app-projects',
  imports: [ProjectDemoComponent],
  template: `
    <section class="section" id="works" aria-labelledby="works-heading">
      <div class="section-head">
        <div>
          <span class="kicker">02 · Selected Work</span>
          <h2 id="works-heading">07 Shipped Projects</h2>
        </div>
        <p class="section-sub">
          Production enterprise platforms and Flutter mobile utilities built end-to-end.
        </p>
      </div>

      <div class="tab-bar" role="tablist" aria-label="Filter projects">
        @for (tab of filters; track tab.key) {
          <button
            type="button"
            class="tab-btn"
            role="tab"
            [attr.data-filter]="tab.key"
            [attr.aria-selected]="activeFilter() === tab.key"
            [class.is-active]="activeFilter() === tab.key"
            (click)="activeFilter.set(tab.key)"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <div class="proj-list">
        @for (item of visibleProjects(); track item.index) {
          <article class="proj-item is-in" data-reveal>
            <div class="proj-idx">{{ item.index }}</div>
            <div>
              <h3 class="proj-title">{{ item.title }}</h3>
              <div class="proj-scope">{{ item.scope }}</div>
            </div>
            <p class="proj-desc">{{ item.description }}</p>
            <div class="proj-right">
              <div class="proj-stack">{{ item.stack }}</div>
              <button
                type="button"
                class="demo-btn"
                (click)="selectedDemo.set(item.index)"
              >
                Live Demo &rarr;
              </button>
            </div>
          </article>
        }
      </div>

      @if (selectedDemo(); as demoIdx) {
        @defer (on immediate) {
          <app-project-demo
            [projectIndex]="demoIdx"
            (closed)="selectedDemo.set(null)"
            (selectIndex)="selectedDemo.set($event)"
          />
        }
      }
    </section>
  `,
  styles: [
    `
      .tab-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 24px;
        border-bottom: 1px solid var(--rule);
        margin-bottom: 8px;
      }

      .tab-btn {
        position: relative;
        padding: 12px 2px;
        font-family: var(--mono);
        font-size: 12px;
        letter-spacing: 0.04em;
        color: var(--fg-faint);
        transition: color 0.2s ease;
      }

      .tab-btn:hover,
      .tab-btn.is-active {
        color: var(--fg);
      }

      .tab-btn.is-active::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: -1px;
        height: 2px;
        background: var(--accent);
      }

      .proj-list {
        display: grid;
      }

      .proj-item {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
        padding: 24px 0;
        border-bottom: 1px solid var(--rule);
        transition: background 0.2s ease, padding-left 0.25s var(--ease);
      }

      @media (min-width: 820px) {
        .proj-item {
          grid-template-columns: 72px 1.2fr 1.5fr 210px;
          gap: 24px;
          align-items: baseline;
        }

        .proj-item:hover {
          padding-left: 10px;
          background: var(--bg-alt);
        }
      }

      .proj-idx {
        font-family: var(--mono);
        font-size: 12px;
        color: var(--accent);
      }

      .proj-title {
        font-size: 18px;
        font-weight: 500;
        letter-spacing: -0.012em;
      }

      .proj-scope {
        font-family: var(--mono);
        font-size: 11px;
        color: var(--fg-faint);
        margin-top: 4px;
      }

      .proj-desc {
        font-size: 14.5px;
        color: var(--fg-soft);
      }

      .proj-right {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
      }

      .proj-stack {
        font-family: var(--mono);
        font-size: 11.5px;
        color: var(--fg-soft);
        text-align: left;
      }

      .demo-btn {
        font-family: var(--mono);
        font-size: 11px;
        letter-spacing: 0.04em;
        color: var(--accent);
        padding: 4px 10px;
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        background: var(--bg);
        transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
      }

      .demo-btn:hover {
        background: var(--accent);
        color: #ffffff;
        border-color: var(--accent);
      }

      @media (min-width: 820px) {
        .proj-right {
          align-items: flex-end;
        }
        .proj-stack {
          text-align: right;
        }
      }
    `,
  ],
})
export class ProjectsComponent {
  protected readonly filters = PROJECT_FILTERS;
  protected readonly activeFilter = signal<ProjectCategory>('all');
  protected readonly selectedDemo = signal<string | null>(null);

  protected readonly visibleProjects = computed(() => {
    const f = this.activeFilter();
    if (f === 'all') return PROJECTS_LIST;
    return PROJECTS_LIST.filter((p) => p.categories.includes(f));
  });
}
