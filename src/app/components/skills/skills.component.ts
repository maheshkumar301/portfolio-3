import { Component } from '@angular/core';
import { SKILL_GROUPS } from '../../data/portfolio.data';

@Component({
  selector: 'app-skills',
  template: `
    <section class="section" id="skills" aria-labelledby="skills-heading">
      <div class="section-head">
        <div>
          <span class="kicker">03 · Technical Stack</span>
          <h2 id="skills-heading">26 Tools &amp; Frameworks</h2>
        </div>
        <p class="section-sub">
          Across web interfaces, mobile &amp; desktop runtimes, backend APIs, and production
          Linux/Docker servers.
        </p>
      </div>

      <div class="skills-cols">
        @for (group of skillGroups; track group.title) {
          <div class="skill-col" data-reveal>
            <div class="skill-col-head">
              <h3>{{ group.title }}</h3>
              <span>{{ group.count }}</span>
            </div>
            <ul>
              @for (item of group.items; track item) {
                <li>{{ item }}</li>
              }
            </ul>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .skills-cols {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
        gap: 28px;
      }

      .skill-col {
        border-top: 1px solid var(--rule-strong);
        padding-top: 16px;
      }

      .skill-col-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        margin-bottom: 12px;
      }

      .skill-col-head h3 {
        font-size: 15px;
        font-weight: 500;
      }

      .skill-col-head span {
        font-family: var(--mono);
        font-size: 12px;
        color: var(--accent);
      }

      .skill-col ul {
        list-style: none;
        display: grid;
        gap: 6px;
        font-size: 14.5px;
        color: var(--fg-soft);
      }
    `,
  ],
})
export class SkillsComponent {
  protected readonly skillGroups = SKILL_GROUPS;
}
