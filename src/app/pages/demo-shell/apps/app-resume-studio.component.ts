import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-live-resume-studio',
  template: `
    <div class="res-grid">
      <div class="editor-box">
        <span class="lbl">RESUME STUDIO EDITOR</span>
        <label class="fld">
          <span>Full Name *</span>
          <input type="text" [value]="name()" (input)="name.set(val($event)); errMsg.set('')" />
        </label>
        <label class="fld">
          <span>Professional Title *</span>
          <input type="text" [value]="role()" (input)="role.set(val($event)); errMsg.set('')" />
        </label>
        <label class="fld">
          <span>Email (Format Validated)</span>
          <input type="email" [value]="email()" (input)="email.set(val($event)); errMsg.set('')" />
        </label>
        <label class="fld">
          <span>Experience Bullet</span>
          <textarea rows="2" [value]="summary()" (input)="summary.set(val($event))"></textarea>
        </label>

        <span class="lbl">SKILLS (MIN 1 REQUIRED)</span>
        <div class="chips">
          @for (s of catalog; track s) {
            <button type="button" class="chip" [class.on]="skills().includes(s)" (click)="toggleSkill(s)">
              {{ skills().includes(s) ? '✓ ' : '+ ' }}{{ s }}
            </button>
          }
        </div>

        <span class="lbl">TEMPLATE</span>
        <div class="chips">
          @for (t of ['Classic', 'Sidebar Accent', 'Minimal']; track t) {
            <button type="button" class="chip" [class.on]="template() === t" (click)="template.set(t)">{{ t }}</button>
          }
        </div>

        @if (errMsg()) {
          <p class="err-box" role="alert">{{ errMsg() }}</p>
        }
        @if (okMsg()) {
          <p class="ok-box" role="status">{{ okMsg() }}</p>
        }
        <button type="button" class="btn-solid" (click)="validateAndExport()">Export A4 PDF Preview &rarr;</button>
      </div>

      <div class="a4-sheet" [class.sidebar]="template() === 'Sidebar Accent'" [class.minimal]="template() === 'Minimal'">
        <div class="a4-head">
          <h2>{{ name() || 'Your Name' }}</h2>
          <p class="role">{{ role() || 'Target Role' }}</p>
          <span class="contact">{{ email() || 'email@example.com' }}</span>
        </div>
        <div class="rule"></div>
        <div class="sec">
          <span class="lbl">SUMMARY</span>
          <p>{{ summary() }}</p>
        </div>
        <div class="sec">
          <span class="lbl">TECHNICAL SKILLS</span>
          <div class="chips">
            @for (sk of skills(); track sk) {
              <span class="tag">{{ sk }}</span>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .res-grid { display: grid; grid-template-columns: 1fr; gap: 18px; align-items: start; }
      @media (min-width: 860px) { .res-grid { grid-template-columns: 0.95fr 1.15fr; } }
      .editor-box, .a4-sheet { padding: 20px; border: 1px solid var(--rule); border-radius: 10px; background: var(--bg-alt); display: flex; flex-direction: column; gap: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); transition: all 0.25s var(--ease); }
      .a4-sheet { background: var(--bg); min-height: 400px; padding: 28px; gap: 14px; border-color: var(--rule-strong); animation: popIn 0.3s var(--ease); }
      .a4-sheet.sidebar { border-left: 6px solid var(--accent); }
      .a4-sheet.minimal { border-style: dashed; }
      .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input, .fld textarea { padding: 8px 10px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; font-size: 13px; }
      .chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .chip { height: 32px; padding: 0 11px; border: 1px solid var(--rule-strong); border-radius: 99px; font-family: var(--mono); font-size: 11px; background: var(--bg); transition: transform 0.15s ease; }
      .chip:active { transform: scale(0.95); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .btn-solid { height: 40px; padding: 0 16px; border-radius: 8px; font-size: 13px; font-weight: 500; }
      .a4-head h2 { font-size: 26px; font-weight: 500; letter-spacing: -0.025em; }
      .role { color: var(--accent); font-size: 14px; font-weight: 500; }
      .contact { font-family: var(--mono); font-size: 11.5px; color: var(--fg-soft); }
      .rule { height: 1px; background: var(--rule-strong); }
      .sec { display: flex; flex-direction: column; gap: 6px; font-size: 13.5px; color: var(--fg-soft); }
      .tag { font-family: var(--mono); font-size: 11px; padding: 3px 9px; border: 1px solid var(--rule-strong); border-radius: 99px; animation: coinPop 0.28s var(--ease); }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; background: var(--bg); animation: shakeX 0.3s ease; }
      .ok-box { padding: 8px 10px; border: 1px solid var(--accent); border-radius: 6px; font-family: var(--mono); font-size: 11px; color: var(--accent); background: var(--bg); animation: coinPop 0.35s var(--ease); }
      @media (max-width: 480px) { .editor-box, .a4-sheet { padding: 14px; } .a4-sheet { min-height: auto; } .a4-head h2 { font-size: 21px; } }
    `,
  ],
})
export class AppResumeStudioComponent {
  protected readonly catalog = ['Python', 'Django', 'Angular', 'Flutter', 'PostgreSQL', 'SQLite', 'Docker'];
  protected readonly name = signal('Alex Morgan');
  protected readonly role = signal('Full-Stack Software Engineer');
  protected readonly email = signal('alex.morgan@example.com');
  protected readonly summary = signal('Designed REST APIs, offline SQLite mobile apps, and real-time dashboards.');
  protected readonly skills = signal(['Python', 'Angular', 'Flutter', 'SQLite']);
  protected readonly template = signal('Classic');
  protected readonly errMsg = signal('');
  protected readonly okMsg = signal('');

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected toggleSkill(sk: string): void {
    this.errMsg.set('');
    this.skills.update((list) =>
      list.includes(sk) ? list.filter((x) => x !== sk) : [...list, sk],
    );
  }

  protected validateAndExport(): void {
    this.errMsg.set('');
    this.okMsg.set('');
    if (this.name().trim().length < 2) {
      this.errMsg.set('Validation: Full Name is required (at least 2 characters).');
      return;
    }
    if (this.role().trim().length < 2) {
      this.errMsg.set('Validation: Professional Title is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email().trim())) {
      this.errMsg.set('Validation: Enter a valid contact email before exporting PDF.');
      return;
    }
    if (this.skills().length === 0) {
      this.errMsg.set('Validation: Select at least 1 technical skill.');
      return;
    }
    this.okMsg.set(`✓ Validated & ready: ${this.template()} A4 Resume (${this.skills().length} skills).`);
  }
}
