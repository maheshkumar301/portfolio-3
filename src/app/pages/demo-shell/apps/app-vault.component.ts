import { Component, computed, signal } from '@angular/core';

interface SecretRecord {
  id: string;
  folder: 'Logins' | 'API Keys' | 'Notes';
  label: string;
  plain: string;
  cipher: string;
  revealed: boolean;
}

@Component({
  selector: 'app-live-vault',
  template: `
    <div class="vault-shell">
      @if (!unlocked()) {
        <div class="lock-card">
          <svg class="padlock-svg" viewBox="0 0 64 64" aria-hidden="true">
            <path class="shackle" d="M20 28V20a12 12 0 0 1 24 0v8" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" />
            <rect x="14" y="28" width="36" height="26" rx="5" fill="var(--bg)" stroke="var(--fg)" stroke-width="3" />
            <circle cx="32" cy="40" r="3.5" fill="var(--accent)" />
          </svg>
          <h3>Vault Locked</h3>
          <p class="muted">Enter 4-digit numeric PIN (Demo PIN: <b>1234</b>) &middot; {{ attemptsLeft() }} attempt(s) left</p>
          <div class="dots">
            @for (i of [0, 1, 2, 3]; track i) {
              <i [class.on]="i < pin().length"></i>
            }
          </div>
          @if (lockErr()) {
            <p class="err-box" role="alert">{{ lockErr() }}</p>
          }
          <div class="keypad">
            @for (k of ['1','2','3','4','5','6','7','8','9','CLR','0','OK']; track k) {
              <button type="button" class="k-btn" (click)="tapPin(k)">{{ k }}</button>
            }
          </div>
          <button type="button" class="btn-outline" (click)="quickUnlock()">Autofill 1234 &amp; Unlock</button>
        </div>
      } @else {
        <div class="vault-bar">
          <div class="pills">
            @for (f of ['ALL', 'Logins', 'API Keys', 'Notes']; track f) {
              <button type="button" class="chip" [class.on]="folder() === f" (click)="folder.set(f)">{{ f }}</button>
            }
          </div>
          <button type="button" class="btn-outline" (click)="lock()">Lock Vault 🔒</button>
        </div>

        <div class="vault-grid">
          <div class="box">
            <span class="lbl">ENCRYPT NEW SECRET (AES-256-GCM)</span>
            <label class="fld">
              <span>Label * (min 3 chars)</span>
              <input type="text" placeholder="GitHub Token" [value]="newLabel()" (input)="newLabel.set(val($event)); formErr.set('')" />
            </label>
            <label class="fld">
              <span>Secret Value * (min 6 chars)</span>
              <input type="text" placeholder="tok_live_9821..." [value]="newSecret()" (input)="newSecret.set(val($event)); formErr.set('')" />
            </label>
            <span class="muted">Strength: <b>{{ strength() }}</b></span>
            @if (formErr()) {
              <p class="err-box" role="alert">{{ formErr() }}</p>
            }
            <button type="button" class="btn-solid" (click)="saveSecret()">Encrypt &amp; Store &rarr;</button>
          </div>

          <div class="box">
            <span class="lbl">STORED VAULT ITEMS ({{ visibleItems().length }})</span>
            @for (it of visibleItems(); track it.id) {
              <div class="item-row">
                <div>
                  <strong>{{ it.label }} <span class="tag">{{ it.folder }}</span></strong>
                  <div class="cipher">{{ it.revealed ? it.plain : it.cipher }}</div>
                </div>
                <button type="button" class="chip" (click)="toggleReveal(it.id)">
                  {{ it.revealed ? 'Hide' : 'Reveal' }}
                </button>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .vault-shell, .box { display: flex; flex-direction: column; gap: 14px; }
      .lock-card { width: min(360px, 100%); margin: 12px auto; padding: 24px; background: var(--bg-alt); border: 1px solid var(--rule-strong); border-radius: 12px; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; animation: popIn 0.3s var(--ease); }
      .padlock-svg { width: 52px; height: 52px; animation: floatBob 2.2s ease-in-out infinite; }
      .dots { display: flex; gap: 12px; }
      .dots i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid var(--fg-soft); transition: transform 0.2s ease; }
      .dots i.on { background: var(--accent); border-color: var(--accent); transform: scale(1.2); }
      .keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; width: 100%; }
      .k-btn { height: 40px; border: 1px solid var(--rule-strong); border-radius: 8px; background: var(--bg); font-family: var(--mono); font-size: 12px; transition: transform 0.12s ease; }
      .k-btn:active { transform: scale(0.94); }
      .vault-bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
      .pills { display: flex; gap: 6px; flex-wrap: wrap; }
      .vault-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; animation: popIn 0.35s var(--ease); }
      @media (min-width: 820px) { .vault-grid { grid-template-columns: 0.9fr 1.2fr; } }
      .box { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); }
      .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input { height: 36px; padding: 0 10px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; }
      .chip, .btn-outline, .btn-solid { height: 34px; padding: 0 12px; border: 1px solid var(--rule-strong); border-radius: 8px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .item-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 11px; background: var(--bg); border: 1px solid var(--rule); border-radius: 8px; animation: popIn 0.25s var(--ease); }
      .tag { font-family: var(--mono); font-size: 10px; padding: 2px 6px; border: 1px solid var(--rule); margin-left: 6px; color: var(--fg-soft); }
      .cipher { font-family: var(--mono); font-size: 11px; color: var(--fg-soft); word-break: break-all; margin-top: 3px; }
      .muted { font-size: 12.5px; color: var(--fg-soft); }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; background: var(--bg); width: 100%; animation: shakeX 0.3s ease; }
      @media (max-width: 480px) { .lock-card, .box { padding: 14px; } .item-row { flex-direction: column; align-items: flex-start; } }
    `,
  ],
})
export class AppVaultComponent {
  protected readonly unlocked = signal(false);
  protected readonly pin = signal('');
  protected readonly lockErr = signal('');
  protected readonly attemptsLeft = signal(3);

  protected readonly folder = signal('ALL');
  protected readonly newLabel = signal('Database Key');
  protected readonly newSecret = signal('pg_secret_901x');
  protected readonly formErr = signal('');

  protected readonly items = signal<SecretRecord[]>([
    { id: '1', folder: 'API Keys', label: 'Staging Deploy Key', plain: 'sk_test_89a1f20c', cipher: 'aes256:9f21ab...e4', revealed: false },
    { id: '2', folder: 'Logins', label: 'Cloud Console', plain: 'admin@demo.local / P@ss#42', cipher: 'aes256:7c04dd...91', revealed: false },
  ]);

  protected readonly visibleItems = computed(() => {
    const f = this.folder();
    return f === 'ALL' ? this.items() : this.items().filter((i) => i.folder === f);
  });

  protected readonly strength = computed(() => {
    const len = this.newSecret().trim().length;
    if (len < 6) return 'Too short';
    if (len < 10) return 'Medium';
    return 'Strong';
  });

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected quickUnlock(): void {
    this.pin.set('1234');
    this.unlocked.set(true);
    this.lockErr.set('');
    this.attemptsLeft.set(3);
  }

  protected tapPin(k: string): void {
    this.lockErr.set('');
    if (k === 'CLR') {
      this.pin.set('');
      return;
    }
    if (k === 'OK') {
      this.verifyPin();
      return;
    }
    if (this.pin().length < 4) {
      const next = this.pin() + k;
      this.pin.set(next);
      if (next.length === 4) this.verifyPin();
    }
  }

  private verifyPin(): void {
    if (this.pin() === '1234') {
      this.unlocked.set(true);
      this.attemptsLeft.set(3);
      return;
    }
    const left = Math.max(0, this.attemptsLeft() - 1);
    this.attemptsLeft.set(left);
    this.pin.set('');
    this.lockErr.set(
      left > 0
        ? `Invalid PIN. Hint: enter 1234 (${left} attempts left).`
        : 'PIN locked briefly — use Autofill 1234 to reset demo.',
    );
  }

  protected lock(): void {
    this.unlocked.set(false);
    this.pin.set('');
  }

  protected toggleReveal(id: string): void {
    this.items.update((list) =>
      list.map((i) => (i.id === id ? { ...i, revealed: !i.revealed } : i)),
    );
  }

  protected async saveSecret(): Promise<void> {
    this.formErr.set('');
    const label = this.newLabel().trim();
    const plain = this.newSecret().trim();
    if (label.length < 3) {
      this.formErr.set('Validation: Secret label must be at least 3 characters.');
      return;
    }
    if (plain.length < 6) {
      this.formErr.set('Validation: Secret value must be at least 6 characters for encryption.');
      return;
    }

    let cipher = `aes256:${plain.length}B`;
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      try {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
        cipher =
          'aes256:' +
          Array.from(new Uint8Array(buf))
            .slice(0, 10)
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('') +
          '...';
      } catch {
        // Fallback summary
      }
    }
    this.items.update((list) => [
      { id: String(Date.now()), folder: 'Notes', label, plain, cipher, revealed: false },
      ...list,
    ]);
    this.newLabel.set('');
    this.newSecret.set('');
  }
}
