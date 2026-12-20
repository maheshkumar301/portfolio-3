import { Component, computed, signal } from '@angular/core';

interface LedgerRow {
  id: number;
  wallet: 'CASH' | 'ACCOUNT';
  kind: 'EXPENSE' | 'INCOME' | 'TRANSFER';
  category: string;
  note: string;
  amount: number;
}

const MONTHLY_BUDGET = 4000;

@Component({
  selector: 'app-live-finezo',
  template: `
    <div class="fz-shell">
      <div class="kpi-row">
        <div class="kpi hero-kpi">
          <span>MONTHLY BUDGET LEFT</span>
          <b class="num">&#8377;{{ budgetLeft() }}</b>
        </div>
        <div class="kpi"><span>TOTAL BALANCE</span><b class="num">&#8377;{{ totalBal() }}</b></div>
        <div class="kpi"><span>HAND CASH</span><b class="num">&#8377;{{ cashBal() }}</b></div>
        <div class="kpi"><span>BANK ACCOUNT</span><b class="num">&#8377;{{ bankBal() }}</b></div>
      </div>

      @if (flowMsg()) {
        <div class="ok-box" role="status">Saved to Offline SQLite: <b>{{ flowMsg() }}</b></div>
      }

      <div class="fz-grid">
        <div class="box">
          <span class="lbl">ADD TRANSACTION OR TRANSFER</span>

          <div class="pills">
            @for (k of ['EXPENSE', 'INCOME', 'TRANSFER']; track k) {
              <button type="button" class="chip" [class.on]="kind() === k" (click)="setKind(k)">
                {{ k === 'EXPENSE' ? 'Expense' : k === 'INCOME' ? 'Income' : 'Transfer' }}
              </button>
            }
          </div>

          @if (kind() !== 'TRANSFER') {
            <div class="pills">
              <button type="button" class="chip" [class.on]="wallet() === 'CASH'" (click)="wallet.set('CASH')">Hand Cash</button>
              <button type="button" class="chip" [class.on]="wallet() === 'ACCOUNT'" (click)="wallet.set('ACCOUNT')">Bank Account</button>
            </div>
            <label class="fld">
              <span>Category</span>
              <select (change)="category.set(val($event))">
                <option value="Food">Food</option>
                <option value="Travel">Travel</option>
                <option value="Bills">Bills</option>
                <option value="Shopping">Shopping</option>
                <option value="Salary">Salary</option>
              </select>
            </label>
          } @else {
            <div class="pills">
              <button type="button" class="chip" [class.on]="transferDir() === 'CASH_TO_BANK'" (click)="transferDir.set('CASH_TO_BANK')">Cash &rarr; Bank</button>
              <button type="button" class="chip" [class.on]="transferDir() === 'BANK_TO_CASH'" (click)="transferDir.set('BANK_TO_CASH')">Bank &rarr; Cash</button>
            </div>
          }

          <label class="fld">
            <span>Amount (&#8377;) *</span>
            <input type="number" min="1" [value]="amountIn()" (input)="amountIn.set(+val($event)); errMsg.set('')" />
          </label>
          <label class="fld">
            <span>Note *</span>
            <input type="text" placeholder="Lunch / ATM withdrawal" [value]="noteIn()" (input)="noteIn.set(val($event)); errMsg.set('')" />
          </label>

          @if (errMsg()) { <p class="err-box" role="alert">{{ errMsg() }}</p> }

          <button type="button" class="btn-solid" (click)="commitTx()">Save Offline Entry &rarr;</button>
        </div>

        <div class="box">
          <div class="row-between">
            <span class="lbl">SPEND CHART &amp; WALLET HISTORY</span>
            <div class="pills">
              @for (f of ['ALL', 'CASH', 'ACCOUNT']; track f) {
                <button type="button" class="chip" [class.on]="walletFilter() === f" (click)="walletFilter.set(f)">{{ f === 'ALL' ? 'All' : f === 'CASH' ? 'Cash' : 'Bank' }}</button>
              }
            </div>
          </div>

          <div class="pacing-card">
            <div class="row-between">
              <span class="muted">Spent this month: <b class="num">&#8377;{{ totalSpend() }} / &#8377;{{ budgetLimit }}</b></span>
              <span class="muted num">{{ budgetPct() }}%</span>
            </div>
            <div class="bar"><i [style.width.%]="budgetPct()" [style.background]="budgetColor()"></i></div>

            <svg class="spark" viewBox="0 0 280 48" aria-hidden="true">
              <defs>
                <linearGradient id="fzGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28" />
                  <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path [attr.d]="sparkArea()" fill="url(#fzGrad)" />
              <path [attr.d]="sparkLine()" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>

          @for (row of filteredRows(); track row.id) {
            <div class="tx-row">
              <div>
                <strong>{{ row.category }}</strong>
                <div class="muted">{{ row.wallet === 'CASH' ? 'Hand Cash' : 'Bank Account' }} · {{ row.note }}</div>
              </div>
              <div class="pills">
                <b class="num" [class.plus]="row.kind === 'INCOME'">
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
      .fz-shell, .box, .pacing-card { display: flex; flex-direction: column; gap: 12px; }
      .kpi-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr)); gap: 10px; }
      .kpi, .box { padding: 14px 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; display: flex; flex-direction: column; gap: 6px; }
      .hero-kpi { border-color: var(--accent); }
      .kpi span, .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .kpi b { font-size: 22px; font-weight: 500; }
      .fz-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .fz-grid { grid-template-columns: 0.9fr 1.3fr; } }
      .pills, .row-between, .tx-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
      .chip, .btn-solid { height: 34px; padding: 0 11px; border: 1px solid var(--rule-strong); border-radius: 4px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .chip.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input, .fld select { height: 36px; padding: 0 10px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; }
      .pacing-card { padding: 12px; background: var(--bg); border: 1px solid var(--rule); border-radius: 4px; gap: 8px; }
      .bar { height: 6px; background: var(--rule); border-radius: 99px; overflow: hidden; }
      .bar i { display: block; height: 100%; transition: width 0.4s var(--ease), background 0.3s ease; }
      .spark { width: 100%; height: 46px; }
      .tx-row { padding: 10px 12px; background: var(--bg); border: 1px solid var(--rule); border-radius: 4px; font-size: 13px; }
      .del-btn { width: 24px; height: 24px; border: 1px solid var(--rule-strong); border-radius: 4px; color: var(--fg-soft); }
      .plus { color: var(--accent); }
      .muted { font-size: 12px; color: var(--fg-soft); }
      @media (max-width: 480px) { .kpi, .box { padding: 12px; } .kpi b { font-size: 19px; } }
    `,
  ],
})
export class AppFinezoComponent {
  protected readonly budgetLimit = MONTHLY_BUDGET;
  protected readonly kind = signal<'EXPENSE' | 'INCOME' | 'TRANSFER'>('EXPENSE');
  protected readonly wallet = signal<'CASH' | 'ACCOUNT'>('CASH');
  protected readonly transferDir = signal<'BANK_TO_CASH' | 'CASH_TO_BANK'>('BANK_TO_CASH');
  protected readonly category = signal('Food');
  protected readonly amountIn = signal(180);
  protected readonly noteIn = signal('Team Lunch');
  protected readonly walletFilter = signal('ALL');
  protected readonly errMsg = signal('');
  protected readonly flowMsg = signal('');

  protected readonly rows = signal<LedgerRow[]>([
    { id: 1, wallet: 'CASH', kind: 'INCOME', category: 'Wallet Top-up', note: 'Opening Hand Cash', amount: 1800 },
    { id: 2, wallet: 'ACCOUNT', kind: 'INCOME', category: 'Salary', note: 'Monthly Deposit', amount: 7500 },
    { id: 3, wallet: 'CASH', kind: 'EXPENSE', category: 'Food', note: 'Breakfast & Coffee', amount: 420 },
    { id: 4, wallet: 'ACCOUNT', kind: 'EXPENSE', category: 'Bills', note: 'Internet Fiber', amount: 950 },
    { id: 5, wallet: 'ACCOUNT', kind: 'EXPENSE', category: 'Shopping', note: 'Desk Cable Kit', amount: 680 },
  ]);

  protected readonly cashBal = computed(() =>
    this.rows().filter((r) => r.wallet === 'CASH').reduce((s, r) => s + (r.kind === 'INCOME' ? r.amount : -r.amount), 0),
  );
  protected readonly bankBal = computed(() =>
    this.rows().filter((r) => r.wallet === 'ACCOUNT').reduce((s, r) => s + (r.kind === 'INCOME' ? r.amount : -r.amount), 0),
  );
  protected readonly totalBal = computed(() => this.cashBal() + this.bankBal());
  protected readonly totalSpend = computed(() =>
    this.rows().filter((r) => r.kind === 'EXPENSE' && !r.category.includes('Transfer')).reduce((s, r) => s + r.amount, 0),
  );
  protected readonly budgetLeft = computed(() => Math.max(0, this.budgetLimit - this.totalSpend()));
  protected readonly budgetPct = computed(() => Math.min(100, Math.round((this.totalSpend() / this.budgetLimit) * 100)));
  protected readonly budgetColor = computed(() => {
    const p = this.budgetPct();
    if (p >= 90) return '#b91c1c';
    if (p >= 75) return '#b45309';
    return 'var(--accent)';
  });

  protected readonly sparkLine = computed(() => {
    const exps = this.rows().filter((r) => r.kind === 'EXPENSE').slice().reverse();
    const pts = exps.length >= 2 ? exps.map((e) => e.amount) : [300, 500, 400];
    const max = Math.max(...pts, 100);
    return pts
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / Math.max(1, pts.length - 1)) * 280).toFixed(1)} ${(42 - (v / max) * 34).toFixed(1)}`)
      .join(' ');
  });

  protected readonly sparkArea = computed(() => `${this.sparkLine()} L280 48 L0 48 Z`);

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
      this.errMsg.set('Enter an amount greater than 0.');
      return;
    }
    if (note.length < 2) {
      this.errMsg.set('Add a short note.');
      return;
    }
    const k = this.kind();
    if (k === 'TRANSFER') {
      const fromCash = this.transferDir() === 'CASH_TO_BANK';
      const sourceBal = fromCash ? this.cashBal() : this.bankBal();
      if (amt > sourceBal) {
        this.errMsg.set(`Not enough money: ₹${sourceBal} available in source wallet.`);
        return;
      }
      const now = Date.now();
      this.rows.update((list) => [
        { id: now + 1, wallet: fromCash ? 'ACCOUNT' : 'CASH', kind: 'INCOME', category: 'Transfer In', note, amount: amt },
        { id: now, wallet: fromCash ? 'CASH' : 'ACCOUNT', kind: 'EXPENSE', category: 'Transfer Out', note, amount: amt },
        ...list,
      ]);
      this.noteIn.set('');
      this.flashFlow(`Transferred ₹${amt}`);
      return;
    }
    const targetWallet = this.wallet();
    if (k === 'EXPENSE') {
      const avail = targetWallet === 'CASH' ? this.cashBal() : this.bankBal();
      if (amt > avail) {
        this.errMsg.set(`Not enough in ${targetWallet === 'CASH' ? 'Hand Cash' : 'Bank Account'} (₹${avail} left).`);
        return;
      }
    }
    this.rows.update((list) => [{ id: Date.now(), wallet: targetWallet, kind: k, category: this.category(), note, amount: amt }, ...list]);
    this.noteIn.set('');
    this.flashFlow(`${k === 'INCOME' ? '+' : '-'}₹${amt} (${targetWallet === 'CASH' ? 'Hand Cash' : 'Bank'})`);
  }

  private flashFlow(msg: string): void {
    this.flowMsg.set(msg);
    setTimeout(() => this.flowMsg.set(''), 3000);
  }

  protected removeTx(id: number): void {
    this.rows.update((list) => list.filter((r) => r.id !== id));
  }
}
