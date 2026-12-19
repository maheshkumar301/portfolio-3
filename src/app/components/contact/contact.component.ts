import { Component, inject, signal } from '@angular/core';
import { EDUCATION_LIST } from '../../data/portfolio.data';
import { LeadGateService } from '../../services/lead-gate.service';

@Component({
  selector: 'app-contact',
  template: `
    <section class="section" id="contact" aria-labelledby="contact-heading">
      <div class="two-col">
        <div data-reveal>
          <span class="kicker">04 &middot; Education (03 Milestones)</span>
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
          <span class="kicker">05 &middot; Protected Contact</span>
          <h2 class="sub-title">Get in Touch</h2>

          <div class="line-item">
            <strong>Direct Email &amp; Phone</strong>
            <span class="mono-muted">Private &middot; Send inquiry below</span>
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
            <button type="button" class="inline-btn" (click)="openResume()">
              {{ gate.unlockedEmail() ? 'Download Resume ↓' : 'Enter email to download ↓' }}
            </button>
          </div>

          <div class="line-item">
            <strong>Location</strong>
            <span>Tiruvannamalai &amp; Chennai, India</span>
          </div>

          @if (submitted()) {
            <div class="inquiry-done" role="status">
              <p>Inquiry recorded for <strong>{{ sentFrom() }}</strong>.</p>
              <button type="button" class="inline-btn" (click)="resetForm()">
                Send another message
              </button>
            </div>
          } @else {
            <form class="inquiry-form" (submit)="onSubmit($event)" novalidate>
              <input
                type="text"
                class="hp-field"
                tabindex="-1"
                autocomplete="off"
                aria-hidden="true"
                [value]="honeypot()"
                (input)="honeypot.set(readVal($event))"
              />

              <div class="inquiry-row">
                <label class="field">
                  <span>Your name *</span>
                  <input
                    type="text"
                    required
                    autocomplete="name"
                    placeholder="Alex Morgan"
                    [value]="name()"
                    (input)="name.set(readVal($event)); errorMsg.set('')"
                  />
                </label>

                <label class="field">
                  <span>Your email *</span>
                  <input
                    type="email"
                    required
                    autocomplete="email"
                    placeholder="alex@company.com"
                    [value]="email()"
                    (input)="email.set(readVal($event)); errorMsg.set('')"
                  />
                </label>
              </div>

              <label class="field">
                <span>Message *</span>
                <textarea
                  rows="3"
                  required
                  placeholder="Share role details or project scope..."
                  [value]="message()"
                  (input)="message.set(readVal($event)); errorMsg.set('')"
                ></textarea>
              </label>

              @if (errorMsg()) {
                <p class="form-err" role="alert">{{ errorMsg() }}</p>
              }

              <button type="submit" class="submit-btn" [disabled]="submitting()">
                {{ submitting() ? 'Sending...' : 'Send Inquiry →' }}
              </button>
            </form>
          }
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

      .line-item .mono-right,
      .line-item .mono-muted {
        font-family: var(--mono);
        font-size: 12px;
        color: var(--fg-soft);
        white-space: nowrap;
      }

      .line-item a {
        overflow-wrap: anywhere;
      }

      .line-item a:hover,
      .inline-btn:hover {
        color: var(--accent);
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      .inline-btn {
        font-size: 14px;
        font-weight: 500;
        color: var(--fg);
        text-align: right;
      }

      .inquiry-form {
        margin-top: 22px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 18px;
        background: var(--bg-alt);
        border: 1px solid var(--rule);
        border-radius: 4px;
      }

      .hp-field {
        position: absolute;
        left: -9999px;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
      }

      .inquiry-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }

      @media (max-width: 540px) {
        .inquiry-row {
          grid-template-columns: 1fr;
        }
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .field span {
        font-family: var(--mono);
        font-size: 11px;
        letter-spacing: 0.04em;
        color: var(--fg-soft);
      }

      .field input,
      .field textarea {
        width: 100%;
        padding: 9px 11px;
        font: inherit;
        font-size: 13.5px;
        color: var(--fg);
        background: var(--bg);
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        outline: none;
        resize: vertical;
        transition: border-color 0.2s ease;
      }

      .field input:focus,
      .field textarea:focus {
        border-color: var(--accent);
      }

      .form-err {
        font-family: var(--mono);
        font-size: 12px;
        color: #b91c1c;
      }

      .submit-btn {
        align-self: flex-start;
        height: 38px;
        padding: 0 18px;
        border-radius: 3px;
        background: var(--fg);
        color: var(--bg);
        font-size: 13.5px;
        font-weight: 500;
        transition: background 0.2s ease, color 0.2s ease;
      }

      .submit-btn:hover:not(:disabled) {
        background: var(--accent);
        color: #ffffff;
      }

      .submit-btn:disabled {
        opacity: 0.6;
      }

      .inquiry-done {
        margin-top: 22px;
        padding: 18px;
        background: var(--bg-alt);
        border: 1px solid var(--rule);
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        font-size: 14px;
        color: var(--fg-soft);
      }

      @media (max-width: 680px) {
        .line-item {
          flex-direction: column;
          gap: 4px;
        }
        .inline-btn {
          text-align: left;
        }
      }
    `,
  ],
})
export class ContactComponent {
  protected readonly gate = inject(LeadGateService);
  protected readonly education = EDUCATION_LIST;

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly message = signal('');
  protected readonly honeypot = signal('');
  protected readonly errorMsg = signal('');
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly sentFrom = signal('');

  protected readVal(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected openResume(): void {
    this.gate.openResumeModal();
  }

  protected resetForm(): void {
    this.submitted.set(false);
    this.name.set('');
    this.email.set('');
    this.message.set('');
    this.errorMsg.set('');
  }

  protected async onSubmit(e: Event): Promise<void> {
    e.preventDefault();
    this.errorMsg.set('');
    this.submitting.set(true);
    try {
      const submittedEmail = this.email().trim();
      await this.gate.submitContactInquiry({
        name: this.name(),
        email: submittedEmail,
        message: this.message(),
        honeypot: this.honeypot(),
      });
      this.sentFrom.set(submittedEmail);
      this.submitted.set(true);
    } catch (err) {
      this.errorMsg.set(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      this.submitting.set(false);
    }
  }
}
