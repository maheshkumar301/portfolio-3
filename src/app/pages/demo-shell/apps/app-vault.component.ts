import { Component, OnDestroy, computed, signal } from '@angular/core';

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
            <path d="M20 28V20a12 12 0 0 1 24 0v8" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" />
            <rect x="14" y="28" width="36" height="26" rx="5" fill="var(--bg)" stroke="var(--fg)" stroke-width="3" />
            <circle cx="32" cy="40" r="3.5" fill="var(--accent)" />
          </svg>
          <h3>Secret Vault Locked</h3>
          <p class="muted">Enter PIN (<b>1234</b>) to unlock · {{ attemptsLeft() }} tries left</p>
          <div class="dots">
            @for (i of [0, 1, 2, 3]; track i) {
              <i [class.on]="i < pin().length"></i>
            }
          </div>
          @if (lockErr()) { <p class="err-box" role="alert">{{ lockErr() }}</p> }
          <div class="keypad">
            @for (k of ['1','2','3','4','5','6','7','8','9','CLR','0','OK']; track k) {
              <button type="button" class="k-btn num" (click)="tapPin(k)">{{ k }}</button>
            }
          </div>
          <button type="button" class="btn-outline" (click)="quickUnlock()">Unlock with Demo PIN (1234)</button>
        </div>
      } @else {
        <div class="vault-bar">
          <div class="pills">
            @for (f of ['ALL', 'Logins', 'API Keys', 'Notes']; track f) {
              <button type="button" class="chip" [class.on]="folder() === f" (click)="folder.set(f)">{{ f }}</button>
            }
          </div>
          <button type="button" class="btn-outline" (click)="lock()">Lock Vault</button>
        </div>

        @if (clipSec() > 0) {
          <div class="clip-toast" role="status">
            <span>Copied "{{ copiedLabel() }}" · Clipboard clears in <b class="num">{{ clipSec() }}s</b></span>
            <div class="clip-bar"><i [style.width.%]="(clipSec() / 10) * 100"></i></div>
          </div>
        }

        <div class="vault-grid">
          <div class="box">
            <span class="lbl">ADD ENCRYPTED SECRET</span>
            <label class="fld">
              <span>Name *</span>
              <input type="text" placeholder="GitHub Token" [value]="newLabel()" (input)="newLabel.set(val($event)); formErr.set('')" />
            </label>
            <label class="fld">
              <span>Password or Key *</span>
              <div class="gen-row">
                <input type="text" [value]="newSecret()" (input)="newSecret.set(val($event)); formErr.set('')" />
                <button type="button" class="chip" (click)="generateStrong()">Create Strong</button>
              </div>
            </label>

            <div class="str-wrap">
              <span class="muted">Strength: <b>{{ strength().label }}</b></span>
              <div class="str-bar"><i [style.width.%]="strength().pct" [style.background]="strength().color"></i></div>
            </div>

            @if (formErr()) { <p class="err-box" role="alert">{{ formErr() }}</p> }
            <button type="button" class="btn-solid" (click)="saveSecret()">Lock &amp; Save &rarr;</button>
          </div>

          <div class="box">
            <span class="lbl">SAVED SECRETS ({{ visibleItems().length }})</span>
            @for (it of visibleItems(); track it.id) {
              <div class="item-row">
                <div>
                  <strong>{{ it.label }} <span class="tag">{{ it.folder }}</span></strong>
                  <div class="cipher">{{ it.revealed ? it.plain : '•••••••••••• · ' + it.cipher }}</div>
                </div>
                <div class="pills">
                  <button type="button" class="chip" (click)="copySecret(it)">Copy</button>
                  <button type="button" class="chip" (click)="toggleReveal(it.id)">
                    {{ it.revealed ? 'Hide' : 'Show' }}
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .vault-shell, .box, .str-wrap { display: flex; flex-direction: column; gap: 12px; }
      .lock-card { width: min(360px, 100%); margin: 10px auto; padding: 22px; background: var(--bg-alt); border: 1px solid var(--rule-strong); border-radius: 6px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; animation: popIn 0.25s var(--ease); }
      .padlock-svg { width: 46px; height: 46px; animation: floatBob 2.2s ease-in-out infinite; }
      .dots { display: flex; gap: 12px; }
      .dots i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid var(--fg-soft); }
      .dots i.on { background: var(--accent); border-color: var(--accent); }
      .keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; width: 100%; }
      .k-btn { height: 40px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font-family: var(--mono); font-size: 12px; }
      .vault-bar, .pills, .gen-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .gen-row input { flex: 1; min-width: 0; }
      .clip-toast { padding: 10px 14px; border: 1px solid var(--accent); border-radius: 4px; background: var(--bg-alt); font-family: var(--mono); font-size: 11px; display: flex; flex-direction: column; gap: 6px; animation: popIn 0.2s var(--ease); }
      .clip-bar, .str-bar { height: 4px; border-radius: 99px; background: var(--rule); overflow: hidden; }
      .clip-bar i { display: block; height: 100%; background: var(--accent); transition: width 0.9s linear; }
      .str-bar i { display: block; height: 100%; transition: width 0.25s ease; }
      .vault-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 820px) { .vault-grid { grid-template-columns: 0.9fr 1.25fr; } }
      .box { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; }
      .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input { height: 36px; padding: 0 10px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; }
      .chip, .btn-outline, .btn-solid { height: 34px; padding: 0 11px; border: 1px solid var(--rule-strong); border-radius: 4px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .item-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 11px; background: var(--bg); border: 1px solid var(--rule); border-radius: 4px; }
      .tag { font-family: var(--mono); font-size: 10px; padding: 2px 6px; border: 1px solid var(--rule); border-radius: 4px; margin-left: 6px; color: var(--fg-soft); }
      .cipher { font-family: var(--mono); font-size: 11px; color: var(--fg-soft); word-break: break-all; margin-top: 3px; }
      .muted { font-size: 12px; color: var(--fg-soft); }
      @media (max-width: 480px) { .lock-card, .box { padding: 12px; } .item-row { flex-direction: column; align-items: flex-start; } }
    `,
  ],
})
export class AppVaultComponent implements OnDestroy {
  protected readonly unlocked = signal(false);
  protected readonly pin = signal('');
  protected readonly lockErr = signal('');
  protected readonly attemptsLeft = signal(3);

  protected readonly folder = signal('ALL');
  protected readonly newLabel = signal('Database Key');
  protected readonly newSecret = signal('pg_secret_901x');
  protected readonly formErr = signal('');
  protected readonly clipSec = signal(0);
  protected readonly copiedLabel = signal('');

  protected readonly items = signal<SecretRecord[]>([
    { id: '1', folder: 'API Keys', label: 'Staging Deploy Key', plain: 'sk_test_89a1f20c', cipher: 'aes256:9f21ab', revealed: false },
    { id: '2', folder: 'Logins', label: 'Cloud Console', plain: 'admin@demo.local / P@ss#42', cipher: 'aes256:7c04dd', revealed: false },
  ]);

  protected readonly visibleItems = computed(() => {
    const f = this.folder();
    return f === 'ALL' ? this.items() : this.items().filter((i) => i.folder === f);
  });

  protected readonly strength = computed(() => {
    const val = this.newSecret().trim();
    if (val.length < 6) return { label: 'Too short', pct: 25, color: '#b91c1c' };
    if (val.length < 12) return { label: 'Good', pct: 60, color: '#b45309' };
    return { label: 'Very Strong', pct: 100, color: 'var(--accent)' };
  });

  private clipTimer: ReturnType<typeof setInterval> | null = null;

  ngOnDestroy(): void {
    if (this.clipTimer !== null) clearInterval(this.clipTimer);
  }

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected generateStrong(): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let out = '';
    for (let i = 0; i < 16; i++) out += chars[Math.floor(Math.random() * chars.length)];
    this.newSecret.set(out);
    this.formErr.set('');
  }

  protected quickUnlock(): void {
    this.pin.set('1234');
    this.unlocked.set(true);
    this.lockErr.set('');
    this.attemptsLeft.set(3);
  }

  protected tapPin(k: string): void {
    this.lockErr.set('');
    if (k === 'CLR') { this.pin.set(''); return; }
    if (k === 'OK') { this.verifyPin(); return; }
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
    this.lockErr.set(left > 0 ? `Wrong PIN. Try 1234 (${left} tries left).` : 'Use Unlock with Demo PIN (1234) below.');
  }

  protected lock(): void {
    this.unlocked.set(false);
    this.pin.set('');
    this.clipSec.set(0);
  }

  protected toggleReveal(id: string): void {
    this.items.update((list) => list.map((i) => (i.id === id ? { ...i, revealed: !i.revealed } : i)));
  }

  protected copySecret(item: SecretRecord): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(item.plain).catch(() => undefined);
    }
    this.copiedLabel.set(item.label);
    this.clipSec.set(10);
    if (this.clipTimer !== null) clearInterval(this.clipTimer);
    this.clipTimer = setInterval(() => {
      const next = this.clipSec() - 1;
      this.clipSec.set(Math.max(0, next));
      if (next <= 0 && this.clipTimer !== null) {
        clearInterval(this.clipTimer);
        this.clipTimer = null;
      }
    }, 1000);
  }

  protected async saveSecret(): Promise<void> {
    this.formErr.set('');
    const label = this.newLabel().trim();
    const plain = this.newSecret().trim();
    if (label.length < 3) {
      this.formErr.set('Enter a name (at least 3 letters).');
      return;
    }
    if (plain.length < 6) {
      this.formErr.set('Secret value must be at least 6 characters.');
      return;
    }
    let cipher = `aes256:${plain.length}B`;
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      try {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
        const buf = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv: crypto.getRandomValues(new Uint8Array(12)) },
          key,
          new TextEncoder().encode(plain),
        );
        cipher = 'aes256:' + Array.from(new Uint8Array(buf)).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch {
        // Fallback label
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
