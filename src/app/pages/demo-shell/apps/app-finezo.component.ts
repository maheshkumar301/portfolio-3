import { Component, computed, signal } from '@angular/core';

interface LedgerRow {
  id: number;
  wallet: 'CASH' | 'ACCOUNT';
  kind: 'EXPENSE' | 'INCOME' | 'TRANSFER';
  category: string;
  note: string;
  amount: number;
}

@Component({
  selector: 'app-live-finezo',
  template: `
    <div class="fz-shell">
      <div class="kpi-row">
        <div class="kpi"><span>NET BALANCE (SQLITE)</span><b>&#8377;{{ totalBal() }}</b></div>
        <div class="kpi"><span>💵 HAND CASH</span><b>&#8377;{{ cashBal() }}</b></div>
        <div class="kpi"><span>🏦 BANK ACCOUNT</span><b>&#8377;{{ bankBal() }}</b></div>
      </div>

      @if (flowMsg()) {
        <div class="flow-toast" role="status">
          <span>💾 SQLite Saved:</span>
          <b>{{ flowMsg() }}</b>
        </div>
      }

      <div class="fz-grid">
        <div class="box">
          <span class="lbl">ADD ENTRY OR WALLET TRANSFER</span>

          <div class="pills">
            @for (k of ['EXPENSE', 'INCOME', 'TRANSFER']; track k) {
              <button type="button" class="chip" [class.on]="kind() === k" (click)="setKind(k)">
                {{ k === 'EXPENSE' ? '➖ Expense' : k === 'INCOME' ? '➕ Income' : '⇄ Transfer' }}
              </button>
            }
          </div>

          @if (kind() !== 'TRANSFER') {
            <div class="pills">
              <button type="button" class="chip" [class.on]="wallet() === 'CASH'" (click)="wallet.set('CASH')">💵 Hand Cash</button>
              <button type="button" class="chip" [class.on]="wallet() === 'ACCOUNT'" (click)="wallet.set('ACCOUNT')">🏦 Bank Account</button>
            </div>
            <label class="fld">
              <span>Category</span>
              <select (change)="category.set(val($event))">
                <option value="🍔 Food">🍔 Food</option>
                <option value="🚌 Travel">🚌 Travel</option>
                <option value="💡 Bills">💡 Bills</option>
                <option value="🛍️ Shopping">🛍️ Shopping</option>
                <option value="💼 Salary / Cash">💼 Salary / Cash</option>
              </select>
            </label>
          } @else {
            <div class="pills">
              <button type="button" class="chip" [class.on]="transferDir() === 'CASH_TO_BANK'" (click)="transferDir.set('CASH_TO_BANK')">
                💵 Hand Cash &rarr; 🏦 Bank
              </button>
              <button type="button" class="chip" [class.on]="transferDir() === 'BANK_TO_CASH'" (click)="transferDir.set('BANK_TO_CASH')">
                🏦 Bank &rarr; 💵 Cash (ATM)
              </button>
            </div>
          }

          <label class="fld">
            <span>Amount (&#8377; &gt; 0) *</span>
            <input type="number" min="1" [value]="amountIn()" (input)="amountIn.set(+val($event)); errMsg.set('')" />
          </label>
          <label class="fld">
            <span>Note *</span>
            <input type="text" placeholder="Lunch / ATM withdrawal" [value]="noteIn()" (input)="noteIn.set(val($event)); errMsg.set('')" />
          </label>

          @if (errMsg()) {
            <p class="err-box" role="alert">{{ errMsg() }}</p>
          }

          <button type="button" class="btn-solid" (click)="commitTx()">Commit to Offline SQLite &rarr;</button>
        </div>

        <div class="box">
          <div class="row-between">
            <span class="lbl">OFFLINE DASHBOARD &amp; LEDGER</span>
            <div class="pills">
              @for (f of ['ALL', 'CASH', 'ACCOUNT']; track f) {
                <button type="button" class="chip" [class.on]="walletFilter() === f" (click)="walletFilter.set(f)">{{ f }}</button>
              }
            </div>
          </div>

          <div class="split-info">
            <span>Expense Share: Hand Cash {{ cashExpPct() }}% &middot; Bank Account {{ 100 - cashExpPct() }}%</span>
            <div class="bar"><i [style.width.%]="cashExpPct()"></i></div>
          </div>

          @for (row of filteredRows(); track row.id) {
            <div class="tx-row">
              <div>
                <strong>{{ row.wallet === 'CASH' ? '💵' : '🏦' }} {{ row.category }}</strong>
                <div class="muted">{{ row.note }}</div>
              </div>
              <div class="pills">
                <b [class.plus]="row.kind === 'INCOME'">
                  {{ row.kind === 'INCOME' ? '+' : '-' }}&#8377;{{ row.amount }}
                </b>
                <button type="button" class="del-btn" aria-label="Delete entry" (click)="removeTx(row.id)">&times;</button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .fz-shell, .box, .split-info { display: flex; flex-direction: column; gap: 12px; }
      .kpi-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 10px; }
      .kpi, .box { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); display: flex; flex-direction: column; gap: 8px; }
      .flow-toast { padding: 10px 14px; border-radius: 8px; background: color-mix(in srgb, var(--accent) 12%, var(--bg)); border: 1px solid var(--accent); display: flex; gap: 8px; align-items: center; font-family: var(--mono); font-size: 11.5px; color: var(--fg); animation: coinPop 0.35s var(--ease); }
      .kpi span, .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .kpi b { font-size: 24px; font-weight: 500; }
      .fz-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .fz-grid { grid-template-columns: 0.95fr 1.25fr; } }
      .pills, .row-between, .tx-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
      .chip, .btn-solid { height: 34px; padding: 0 12px; border: 1px solid var(--rule-strong); border-radius: 8px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); transition: transform 0.15s ease; }
      .chip:active { transform: scale(0.95); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input, .fld select { height: 36px; padding: 0 10px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; }
      .bar { height: 7px; background: var(--rule); border-radius: 99px; overflow: hidden; }
      .bar i { display: block; height: 100%; background: var(--accent); transition: width 0.45s var(--ease); }
      .tx-row { padding: 10px 12px; background: var(--bg); border: 1px solid var(--rule); border-radius: 8px; font-size: 13px; animation: popIn 0.28s var(--ease); }
      .del-btn { width: 24px; height: 24px; border: 1px solid var(--rule-strong); border-radius: 4px; color: var(--fg-soft); }
      .plus { color: var(--accent); }
      .muted, .split-info { font-size: 12px; color: var(--fg-soft); }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; background: var(--bg); animation: shakeX 0.3s ease; }
      @media (max-width: 480px) { .kpi, .box { padding: 12px; } .kpi b { font-size: 20px; } }
    `,
  ],
})
export class AppFinezoComponent {
  protected readonly kind = signal<'EXPENSE' | 'INCOME' | 'TRANSFER'>('EXPENSE');
  protected readonly wallet = signal<'CASH' | 'ACCOUNT'>('CASH');
  protected readonly transferDir = signal<'BANK_TO_CASH' | 'CASH_TO_BANK'>('BANK_TO_CASH');
  protected readonly category = signal('🍔 Food');
  protected readonly amountIn = signal(180);
  protected readonly noteIn = signal('Team Lunch');
  protected readonly walletFilter = signal('ALL');
  protected readonly errMsg = signal('');
  protected readonly flowMsg = signal('');

  protected readonly rows = signal<LedgerRow[]>([
    { id: 1, wallet: 'CASH', kind: 'INCOME', category: '💼 Wallet Top-up', note: 'Opening Hand Cash', amount: 1800 },
    { id: 2, wallet: 'ACCOUNT', kind: 'INCOME', category: '💼 Salary', note: 'Monthly Deposit', amount: 7500 },
    { id: 3, wallet: 'CASH', kind: 'EXPENSE', category: '🍔 Food', note: 'Breakfast', amount: 350 },
    { id: 4, wallet: 'ACCOUNT', kind: 'EXPENSE', category: '💡 Bills', note: 'Internet Fiber', amount: 700 },
  ]);

  protected readonly cashBal = computed(() =>
    this.rows()
      .filter((r) => r.wallet === 'CASH')
      .reduce((s, r) => s + (r.kind === 'INCOME' ? r.amount : -r.amount), 0),
  );
  protected readonly bankBal = computed(() =>
    this.rows()
      .filter((r) => r.wallet === 'ACCOUNT')
      .reduce((s, r) => s + (r.kind === 'INCOME' ? r.amount : -r.amount), 0),
  );
  protected readonly totalBal = computed(() => this.cashBal() + this.bankBal());

  protected readonly cashExpPct = computed(() => {
    const exp = this.rows().filter((r) => r.kind === 'EXPENSE');
    const tot = exp.reduce((s, r) => s + r.amount, 0);
    if (!tot) return 50;
    const cash = exp.filter((r) => r.wallet === 'CASH').reduce((s, r) => s + r.amount, 0);
    return Math.round((cash / tot) * 100);
  });

  protected readonly filteredRows = computed(() => {
    const f = this.walletFilter();
    return f === 'ALL' ? this.rows() : this.rows().filter((r) => r.wallet === f);
  });

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected setKind(k: string): void {
    this.kind.set(k as 'EXPENSE' | 'INCOME' | 'TRANSFER');
    this.errMsg.set('');
  }

  protected commitTx(): void {
    this.errMsg.set('');
    const amt = Math.round(this.amountIn());
    const note = this.noteIn().trim();
    if (!Number.isFinite(amt) || amt <= 0) {
      this.errMsg.set('Validation: Enter an amount greater than 0.');
      return;
    }
    if (note.length < 2) {
      this.errMsg.set('Validation: Add a short note for this SQLite transaction.');
      return;
    }

    const k = this.kind();
    if (k === 'TRANSFER') {
      const fromCash = this.transferDir() === 'CASH_TO_BANK';
      const sourceBal = fromCash ? this.cashBal() : this.bankBal();
      if (amt > sourceBal) {
        this.errMsg.set(`Insufficient funds: only ₹${sourceBal} available in source wallet.`);
        return;
      }
      const now = Date.now();
      this.rows.update((list) => [
        { id: now + 1, wallet: fromCash ? 'ACCOUNT' : 'CASH', kind: 'INCOME', category: '⇄ Transfer In', note, amount: amt },
        { id: now, wallet: fromCash ? 'CASH' : 'ACCOUNT', kind: 'EXPENSE', category: '⇄ Transfer Out', note, amount: amt },
        ...list,
      ]);
      this.noteIn.set('');
      this.flashFlow(`Transferred ₹${amt} (${fromCash ? 'Hand Cash → Bank' : 'Bank → Hand Cash'})`);
      return;
    }

    const targetWallet = this.wallet();
    if (k === 'EXPENSE') {
      const avail = targetWallet === 'CASH' ? this.cashBal() : this.bankBal();
      if (amt > avail) {
        this.errMsg.set(
          `Blocked: Insufficient ${targetWallet === 'CASH' ? 'Hand Cash' : 'Bank Account'} (₹${avail} available).`,
        );
        return;
      }
    }

    this.rows.update((list) => [
      { id: Date.now(), wallet: targetWallet, kind: k, category: this.category(), note, amount: amt },
      ...list,
    ]);
    this.noteIn.set('');
    this.flashFlow(`${k === 'INCOME' ? '+' : '-'}₹${amt} · ${targetWallet === 'CASH' ? 'Hand Cash' : 'Bank Account'}`);
  }

  private flashFlow(msg: string): void {
    this.flowMsg.set(msg);
    setTimeout(() => this.flowMsg.set(''), 3000);
  }

  protected removeTx(id: number): void {
    this.rows.update((list) => list.filter((r) => r.id !== id));
  }
}
