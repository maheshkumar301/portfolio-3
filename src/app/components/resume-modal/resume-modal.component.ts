import { Component, HostListener, inject, signal } from '@angular/core';
import { LeadGateService } from '../../services/lead-gate.service';

@Component({
  selector: 'app-resume-modal',
  template: `
    @if (gate.modalOpen()) {
      <div
        class="backdrop"
        (click)="onBackdrop($event)"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-modal-title"
      >
        <div class="modal-card">
          <div class="modal-head">
            <span class="modal-kicker">PROTECTED ACCESS &middot; RESUME (PDF)</span>
            <button
              type="button"
              class="modal-close"
              aria-label="Close resume dialog"
              (click)="close()"
            >
              &times;
            </button>
          </div>

          <h3 id="resume-modal-title" class="modal-title">
            {{ showUnlocked() ? 'Resume Unlocked' : 'Enter your email to download' }}
          </h3>

          <p class="modal-copy">
            @if (showUnlocked()) {
              Verified for <strong>{{ gate.unlockedEmail() }}</strong>. Your PDF download should
              begin automatically, or trigger it below.
            } @else {
              Please share your email address to unlock the PDF resume. Direct contact details are
              protected from open scraping.
            }
          </p>

          @if (showUnlocked()) {
            <div class="unlocked-actions">
              <button
                type="button"
                class="btn-primary"
                [disabled]="submitting()"
                (click)="redownload()"
              >
                {{ submitting() ? 'Preparing PDF...' : 'Download Resume (PDF) ↓' }}
              </button>
              <button type="button" class="btn-ghost" (click)="switchEmail()">
                Use a different email
              </button>
            </div>
          } @else {
            <form class="modal-form" (submit)="onSubmit($event)" novalidate>
              <input
                type="text"
                class="hp-field"
                tabindex="-1"
                autocomplete="off"
                aria-hidden="true"
                [value]="honeypot()"
                (input)="honeypot.set(readVal($event))"
              />

              <label class="field">
                <span>Email address *</span>
                <input
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="recruiter@company.com"
                  [value]="email()"
                  (input)="email.set(readVal($event)); errorMsg.set('')"
                />
              </label>

              <div class="field-row">
                <label class="field">
                  <span>Your name</span>
                  <input
                    type="text"
                    autocomplete="name"
                    placeholder="Optional"
                    [value]="name()"
                    (input)="name.set(readVal($event))"
                  />
                </label>

                <label class="field">
                  <span>Company</span>
                  <input
                    type="text"
                    autocomplete="organization"
                    placeholder="Optional"
                    [value]="company()"
                    (input)="company.set(readVal($event))"
                  />
                </label>
              </div>

              @if (errorMsg()) {
                <p class="form-err" role="alert">{{ errorMsg() }}</p>
              }

              <div class="form-actions">
                <button type="submit" class="btn-primary" [disabled]="submitting()">
                  {{ submitting() ? 'Unlocking...' : 'Unlock & Download PDF →' }}
                </button>
                <button type="button" class="btn-ghost" (click)="close()">Cancel</button>
              </div>
            </form>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 120;
        background: rgba(15, 15, 14, 0.56);
        backdrop-filter: blur(5px);
        display: grid;
        place-items: center;
        padding: 20px;
      }

      .modal-card {
        width: min(460px, 100%);
        background: var(--bg);
        color: var(--fg);
        border: 1px solid var(--rule-strong);
        border-radius: 5px;
        padding: 26px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .modal-kicker {
        font-family: var(--mono);
        font-size: 11px;
        letter-spacing: 0.08em;
        color: var(--accent);
      }

      .modal-close {
        width: 30px;
        height: 30px;
        display: grid;
        place-items: center;
        font-size: 20px;
        line-height: 1;
        color: var(--fg-soft);
        border: 1px solid var(--rule);
        border-radius: 3px;
      }

      .modal-close:hover {
        color: var(--fg);
        border-color: var(--fg);
      }

      .modal-title {
        font-size: 24px;
        font-weight: 500;
        letter-spacing: -0.025em;
        line-height: 1.15;
      }

      .modal-copy {
        font-size: 14px;
        color: var(--fg-soft);
        line-height: 1.5;
      }

      .modal-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 4px;
      }

      .hp-field {
        position: absolute;
        left: -9999px;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
      }

      .field-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }

      @media (max-width: 480px) {
        .field-row {
          grid-template-columns: 1fr;
        }
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .field span {
        font-family: var(--mono);
        font-size: 11px;
        letter-spacing: 0.04em;
        color: var(--fg-soft);
      }

      .field input {
        width: 100%;
        height: 40px;
        padding: 0 12px;
        font: inherit;
        font-size: 14px;
        color: var(--fg);
        background: var(--bg-alt);
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        outline: none;
        transition: border-color 0.2s ease;
      }

      .field input:focus {
        border-color: var(--accent);
      }

      .form-err {
        font-family: var(--mono);
        font-size: 12px;
        color: #b91c1c;
      }

      .form-actions,
      .unlocked-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 4px;
      }

      .btn-primary {
        height: 40px;
        padding: 0 18px;
        border-radius: 3px;
        background: var(--fg);
        color: var(--bg);
        font-size: 13.5px;
        font-weight: 500;
        transition: background 0.2s ease, color 0.2s ease;
      }

      .btn-primary:hover:not(:disabled) {
        background: var(--accent);
        color: #ffffff;
      }

      .btn-primary:disabled {
        opacity: 0.6;
      }

      .btn-ghost {
        height: 40px;
        padding: 0 14px;
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        font-size: 13px;
        color: var(--fg-soft);
      }

      .btn-ghost:hover {
        color: var(--fg);
        border-color: var(--fg);
      }
    `,
  ],
})
export class ResumeModalComponent {
  protected readonly gate = inject(LeadGateService);

  protected readonly email = signal('');
  protected readonly name = signal('');
  protected readonly company = signal('');
  protected readonly honeypot = signal('');
  protected readonly errorMsg = signal('');
  protected readonly submitting = signal(false);
  protected readonly forceForm = signal(false);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.gate.modalOpen()) {
      this.close();
    }
  }

  protected showUnlocked(): boolean {
    return Boolean(this.gate.unlockedEmail()) && !this.forceForm();
  }

  protected readVal(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) {
      this.close();
    }
  }

  protected close(): void {
    this.errorMsg.set('');
    this.forceForm.set(false);
    this.gate.closeResumeModal();
  }

  protected switchEmail(): void {
    this.forceForm.set(true);
    this.errorMsg.set('');
  }

  protected async redownload(): Promise<void> {
    this.submitting.set(true);
    try {
      await this.gate.triggerResumeDownload();
    } finally {
      this.submitting.set(false);
    }
  }

  protected async onSubmit(e: Event): Promise<void> {
    e.preventDefault();
    this.errorMsg.set('');
    this.submitting.set(true);
    try {
      await this.gate.submitResumeRequest({
        email: this.email(),
        name: this.name(),
        company: this.company(),
        honeypot: this.honeypot(),
      });
      this.forceForm.set(false);
    } catch (err) {
      this.errorMsg.set(err instanceof Error ? err.message : 'Unable to unlock resume.');
    } finally {
      this.submitting.set(false);
    }
  }
}
