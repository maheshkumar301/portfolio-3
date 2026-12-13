import { Component } from '@angular/core';
import { EXPERIENCE_LIST } from '../../data/portfolio.data';

@Component({
  selector: 'app-experience',
  template: `
    <section class="section" id="experience" aria-labelledby="exp-heading">
      <div class="section-head">
        <div>
          <span class="kicker">01 · Experience</span>
          <h2 id="exp-heading">Roles &amp; Scope</h2>
        </div>
        <p class="section-sub">
          Two engineering roles spanning healthcare billing, offline retail POS, logistics tracking,
          and cross-platform mobile releases.
        </p>
      </div>

      @for (exp of experiences; track exp.company) {
        <article class="exp-row" data-reveal>
          <div>
            <div class="exp-dates">{{ exp.dates }}</div>
            <div class="exp-loc">{{ exp.location }}</div>
          </div>
          <div>
            <h3 class="exp-role">{{ exp.role }}</h3>
            <div class="exp-company">{{ exp.company }}</div>
            <ul class="exp-list">
              @for (item of exp.highlights; track item.lead) {
                <li>
                  <strong>{{ item.lead }}</strong> {{ item.detail }}
                </li>
              }
            </ul>
          </div>
        </article>
      }
    </section>
  `,
  styles: [
    `
      .exp-row {
        display: grid;
        grid-template-columns: 1fr;
        gap: 18px;
        padding: 28px 0;
        border-top: 1px solid var(--rule);
      }

      @media (min-width: 820px) {
        .exp-row {
          grid-template-columns: 280px 1fr;
          gap: 32px;
        }
      }

      .exp-dates {
        font-family: var(--mono);
        font-size: 12.5px;
        color: var(--fg);
        margin-bottom: 4px;
      }

      .exp-loc {
        font-size: 13.5px;
        color: var(--fg-faint);
      }

      .exp-role {
        font-size: 21px;
        font-weight: 500;
        letter-spacing: -0.015em;
      }

      .exp-company {
        font-size: 15px;
        color: var(--accent);
        margin: 2px 0 14px;
      }

      .exp-list {
        list-style: none;
        display: grid;
        gap: 9px;
      }

      .exp-list li {
        position: relative;
        padding-left: 16px;
        font-size: 15px;
        color: var(--fg-soft);
      }

      .exp-list li::before {
        content: '—';
        position: absolute;
        left: 0;
        color: var(--fg-faint);
      }

      .exp-list strong {
        color: var(--fg);
        font-weight: 500;
      }
    `,
  ],
})
export class ExperienceComponent {
  protected readonly experiences = EXPERIENCE_LIST;
}
