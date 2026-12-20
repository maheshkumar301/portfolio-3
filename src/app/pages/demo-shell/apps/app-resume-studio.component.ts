import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-live-resume-studio',
  template: `
    <div class="res-grid">
      <div class="editor-box">
        <div class="row-top">
          <span class="lbl">RESUME DETAILS</span>
          <span class="ats-pill num" [class.st-ok]="atsScore() >= 85" [class.st-warn]="atsScore() < 85">
            Quality Score: {{ atsScore() }}%
          </span>
        </div>

        <label class="fld">
          <span>Full Name *</span>
          <input type="text" [value]="name()" (input)="name.set(val($event)); errMsg.set('')" />
        </label>
        <label class="fld">
          <span>Job Title *</span>
          <input type="text" [value]="role()" (input)="role.set(val($event)); errMsg.set('')" />
        </label>
        <label class="fld">
          <span>Email Address *</span>
          <input type="email" [value]="email()" (input)="email.set(val($event)); errMsg.set('')" />
        </label>
        <label class="fld">
          <span>Highlight Summary (Include numbers like 40% for higher score)</span>
          <textarea rows="3" [value]="summary()" (input)="summary.set(val($event))"></textarea>
        </label>

        <span class="lbl">SKILLS (PICK AT LEAST 1)</span>
        <div class="chips">
          @for (s of catalog; track s) {
            <button type="button" class="chip" [class.on]="skills().includes(s)" (click)="toggleSkill(s)">
              {{ skills().includes(s) ? '✓ ' : '+ ' }}{{ s }}
            </button>
          }
        </div>

        <span class="lbl">PAGE STYLE</span>
        <div class="chips">
          @for (t of ['Classic', 'Sidebar Accent', 'Minimal']; track t) {
            <button type="button" class="chip" [class.on]="template() === t" (click)="template.set(t)">{{ t }}</button>
          }
          <button type="button" class="chip" [class.on]="showJson()" (click)="showJson.set(!showJson())">View Data</button>
        </div>

        @if (errMsg()) { <p class="err-box" role="alert">{{ errMsg() }}</p> }
        @if (okMsg()) { <p class="ok-box" role="status">{{ okMsg() }}</p> }
        <button type="button" class="btn-solid" (click)="validateAndExport()">Check &amp; Prepare PDF &rarr;</button>
      </div>

      @if (showJson()) {
        <div class="editor-box">
          <div class="row-top">
            <span class="lbl">STRUCTURED RESUME DATA</span>
            <button type="button" class="chip" (click)="showJson.set(false)">Back to Page</button>
          </div>
          <pre class="code-json">{{ jsonPreview() }}</pre>
        </div>
      } @else {
        <div class="a4-sheet" [class.sidebar]="template() === 'Sidebar Accent'" [class.minimal]="template() === 'Minimal'">
          <div class="a4-head">
            <h2>{{ name() || 'Your Name' }}</h2>
            <p class="role">{{ role() || 'Job Title' }}</p>
            <span class="contact">{{ email() || 'email@example.com' }}</span>
          </div>
          <div class="rule"></div>
          <div class="sec">
            <span class="lbl">SUMMARY</span>
            <p>{{ summary() }}</p>
          </div>
          <div class="sec">
            <span class="lbl">SKILLS ({{ skills().length }})</span>
            <div class="chips">
              @for (sk of skills(); track sk) {
                <span class="tag">{{ sk }}</span>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .res-grid { display: grid; grid-template-columns: 1fr; gap: 18px; align-items: start; }
      @media (min-width: 860px) { .res-grid { grid-template-columns: 0.95fr 1.15fr; } }
      .editor-box, .a4-sheet { padding: 18px; border: 1px solid var(--rule); border-radius: 6px; background: var(--bg-alt); display: flex; flex-direction: column; gap: 10px; }
      .a4-sheet { background: var(--bg); min-height: 400px; padding: 26px; gap: 14px; border-color: var(--rule-strong); animation: popIn 0.25s var(--ease); }
      .a4-sheet.sidebar { border-left: 6px solid var(--accent); }
      .a4-sheet.minimal { border-style: dashed; }
      .row-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .ats-pill { font-family: var(--mono); font-size: 11px; padding: 3px 9px; border-radius: 4px; border: 1px solid var(--rule-strong); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input, .fld textarea { padding: 8px 10px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; }
      .chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .chip { height: 32px; padding: 0 11px; border: 1px solid var(--rule-strong); border-radius: 4px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .btn-solid { height: 40px; padding: 0 16px; border-radius: 4px; font-size: 13px; font-weight: 500; }
      .a4-head h2 { font-size: 25px; font-weight: 500; letter-spacing: -0.025em; }
      .role { color: var(--accent); font-size: 14px; font-weight: 500; }
      .contact { font-family: var(--mono); font-size: 11.5px; color: var(--fg-soft); }
      .rule { height: 1px; background: var(--rule-strong); }
      .sec { display: flex; flex-direction: column; gap: 6px; font-size: 13.5px; color: var(--fg-soft); }
      .tag { font-family: var(--mono); font-size: 11px; padding: 3px 9px; border: 1px solid var(--rule-strong); border-radius: 4px; }
      .code-json { padding: 12px; font-family: var(--mono); font-size: 11.5px; background: var(--bg); border: 1px solid var(--rule); border-radius: 4px; white-space: pre-wrap; }
      @media (max-width: 480px) { .editor-box, .a4-sheet { padding: 14px; } .a4-sheet { min-height: auto; } .a4-head h2 { font-size: 21px; } }
    `,
  ],
})
export class AppResumeStudioComponent {
  protected readonly catalog = ['Python', 'Django', 'Angular', 'Flutter', 'PostgreSQL', 'SQLite', 'Docker'];
  protected readonly name = signal('Alex Morgan');
  protected readonly role = signal('Full-Stack Software Engineer');
  protected readonly email = signal('alex.morgan@example.com');
  protected readonly summary = signal('Designed REST APIs handling 40% faster data updates and offline SQLite storage.');
  protected readonly skills = signal(['Python', 'Angular', 'Flutter', 'SQLite']);
  protected readonly template = signal('Classic');
  protected readonly showJson = signal(false);
  protected readonly errMsg = signal('');
  protected readonly okMsg = signal('');

  protected readonly atsScore = computed(() => {
    let score = 20;
    if (this.name().trim().length >= 2) score += 15;
    if (this.role().trim().length >= 2) score += 15;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email().trim())) score += 15;
    if (/\d+%?/.test(this.summary())) score += 15;
    score += Math.min(20, this.skills().length * 5);
    return Math.min(100, score);
  });

  protected readonly jsonPreview = computed(() =>
    JSON.stringify({ name: this.name(), role: this.role(), email: this.email(), summary: this.summary(), skills: this.skills(), style: this.template() }, null, 2),
  );

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected toggleSkill(sk: string): void {
    this.errMsg.set('');
    this.skills.update((list) => (list.includes(sk) ? list.filter((x) => x !== sk) : [...list, sk]));
  }

  protected validateAndExport(): void {
    this.errMsg.set('');
    this.okMsg.set('');
    if (this.name().trim().length < 2) {
      this.errMsg.set('Enter your full name.');
      return;
    }
    if (this.role().trim().length < 2) {
      this.errMsg.set('Enter a job title.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email().trim())) {
      this.errMsg.set('Enter a valid email address.');
      return;
    }
    if (this.skills().length === 0) {
      this.errMsg.set('Select at least 1 skill.');
      return;
    }
    this.okMsg.set(`Ready to save ${this.template()} A4 PDF (${this.atsScore()}% quality score).`);
  }
}
