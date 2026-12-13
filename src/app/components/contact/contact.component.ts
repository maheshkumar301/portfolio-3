import { Component } from '@angular/core';
import {
  EDUCATION_LIST,
  RESUME_DOWNLOAD_NAME,
  RESUME_PDF_PATH,
} from '../../data/portfolio.data';

@Component({
  selector: 'app-contact',
  template: `
    <section class="section" id="contact" aria-labelledby="contact-heading">
      <div class="two-col">
        <div data-reveal>
          <span class="kicker">04 · Education (03 Milestones)</span>
          <h2 id="contact-heading" class="sub-title">Academic Record</h2>
          @for (edu of education; track edu.degree) {
            <div class="line-item">
              <div>
                <strong>{{ edu.degree }}</strong>
                <span>{{ edu.institution }}</span>
              </div>
              <span class="mono-right">{{ edu.period }}</span>
            </div>
          }
        </div>

        <div data-reveal>
          <span class="kicker">05 · Direct Contact</span>
          <h2 class="sub-title">Get in Touch</h2>
          <div class="line-item">
            <strong>Email</strong>
            <a href="mailto:maheshkumar30102@gmail.com">maheshkumar30102&#64;gmail.com</a>
          </div>
          <div class="line-item">
            <strong>Phone</strong>
            <a href="tel:+919585233804">+91 95852 33804</a>
          </div>
          <div class="line-item">
            <strong>LinkedIn</strong>
            <a
              href="https://www.linkedin.com/in/maheshkumar-s-5722a31b7"
              target="_blank"
              rel="noopener noreferrer"
            >
              in.linkedin.com/in/maheshkumar-s-5722a31b7
            </a>
          </div>
          <div class="line-item">
            <strong>Resume (PDF)</strong>
            <a [href]="resumePath" [attr.download]="resumeName">Download Resume ↓</a>
          </div>
          <div class="line-item">
            <strong>Location</strong>
            <span>Tiruvannamalai &amp; Chennai, India</span>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .two-col {
        display: grid;
        grid-template-columns: 1fr;
        gap: 40px;
      }

      @media (min-width: 820px) {
        .two-col {
          grid-template-columns: 1fr 1fr;
          gap: 56px;
        }
      }

      .sub-title {
        margin-top: 8px;
        font-size: clamp(24px, 3vw, 34px);
        font-weight: 500;
        letter-spacing: -0.02em;
      }

      .line-item {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 16px;
        padding: 15px 0;
        border-bottom: 1px solid var(--rule);
        font-size: 14.5px;
      }

      .line-item:first-of-type {
        border-top: 1px solid var(--rule);
        margin-top: 16px;
      }

      .line-item strong {
        display: block;
        font-weight: 500;
        color: var(--fg);
      }

      .line-item span {
        color: var(--fg-soft);
        font-size: 13.5px;
      }

      .line-item .mono-right {
        font-family: var(--mono);
        font-size: 12px;
        color: var(--fg-soft);
        white-space: nowrap;
      }

      .line-item a {
        overflow-wrap: anywhere;
      }

      .line-item a:hover {
        color: var(--accent);
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      @media (max-width: 680px) {
        .line-item {
          flex-direction: column;
          gap: 4px;
        }
      }
    `,
  ],
})
export class ContactComponent {
  protected readonly education = EDUCATION_LIST;
  protected readonly resumePath = RESUME_PDF_PATH;
  protected readonly resumeName = RESUME_DOWNLOAD_NAME;
}
