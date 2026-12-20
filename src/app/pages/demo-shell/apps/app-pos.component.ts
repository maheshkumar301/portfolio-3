import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';

interface MenuItem {
  id: string;
  name: string;
  price: number;
}

interface CartRow {
  item: MenuItem;
  qty: number;
}

interface KotItemLine {
  label: string;
  done: boolean;
}

interface KotTicket {
  id: number;
  source: 'Dine-In' | 'Takeaway' | 'Online';
  table: string;
  lines: KotItemLine[];
  total: number;
  elapsedSec: number;
  ready: boolean;
  synced: boolean;
}

const MENU: MenuItem[] = [
  { id: 'c1', name: 'Filter Coffee', price: 45 },
  { id: 'c2', name: 'Masala Dosa', price: 110 },
  { id: 'c3', name: 'Veg Pulao', price: 160 },
  { id: 'c4', name: 'Paneer Wrap', price: 140 },
  { id: 'c5', name: 'Fresh Lime', price: 50 },
  { id: 'c6', name: 'Idli Vada', price: 85 },
];

@Component({
  selector: 'app-live-pos',
  template: `
    <div class="pos-shell">
      <div class="pos-bar">
        <button type="button" class="wifi-btn" [class.off]="!wifiOn()" (click)="toggleWifi()">
          {{ wifiOn() ? 'Wi-Fi: Online (Cloud Sync)' : 'Wi-Fi: Offline (Saved Locally)' }}
        </button>
        <div class="pills">
          @if (lastBumped(); as undo) {
            <button type="button" class="undo-btn" (click)="recallLast()">Undo Order #{{ undo.id }}</button>
          }
          @if (offlineCount() > 0) {
            <button type="button" class="btn-solid" (click)="syncQueue()">
              Sync {{ offlineCount() }} Waiting Order(s) &rarr;
            </button>
          }
          <span class="badge num">Open Orders: {{ activeTickets().length }}</span>
        </div>
      </div>

      @if (posErr()) {
        <p class="err-box" role="alert">{{ posErr() }}</p>
      }

      <div class="pos-grid">
        <div class="box">
          <span class="lbl">1. SELECT TABLE OR CHANNEL</span>
          <div class="table-row">
            @for (t of tables; track t) {
              <button type="button" class="t-btn" [class.on]="selectedTable() === t" (click)="selectedTable.set(t); posErr.set('')">
                {{ t }}
              </button>
            }
          </div>

          <span class="lbl">2. ADD MENU ITEMS ({{ selectedTable() }})</span>
          <div class="menu-grid">
            @for (m of menu; track m.id) {
              <button type="button" class="m-card" (click)="addItem(m)">
                <span>{{ m.name }}</span>
                <b class="num">&#8377;{{ m.price }}</b>
              </button>
            }
          </div>

          <span class="lbl">3. ORDER SUMMARY</span>
          @for (row of cart(); track row.item.id) {
            <div class="bill-row">
              <span>{{ row.item.name }} &times; {{ row.qty }}</span>
              <div class="pills">
                <button type="button" class="q-btn" (click)="adjustQty(row.item.id, -1)">-</button>
                <button type="button" class="q-btn" (click)="adjustQty(row.item.id, 1)">+</button>
                <b class="num">&#8377;{{ row.item.price * row.qty }}</b>
              </div>
            </div>
          }
          <div class="bill-row total-row"><span>Total (with 5% tax)</span><b class="num">&#8377;{{ grandTotal() }}</b></div>
          <button type="button" class="btn-solid" (click)="placeKot()">Send to Kitchen Screen &rarr;</button>
        </div>

        <div class="box">
          <div class="bill-row">
            <span class="lbl">KITCHEN TICKET BOARD</span>
            <span class="muted">Tap an item to check it off</span>
          </div>

          @if (activeTickets().length === 0) {
            <div class="kds-empty">All kitchen orders completed. Add an order on the left.</div>
          }

          <div class="chit-grid">
            @for (k of activeTickets(); track k.id) {
              <article class="chit" [class.warn]="k.elapsedSec >= 120 && k.elapsedSec < 240" [class.crit]="k.elapsedSec >= 240">
                <div class="chit-head">
                  <div>
                    <span class="src-tag">{{ k.source }}</span>
                    <strong> #{{ k.id }} · {{ k.table }}</strong>
                  </div>
                  <span class="badge num">{{ fmtTime(k.elapsedSec) }}</span>
                </div>

                <div class="chit-lines">
                  @for (ln of k.lines; track $index) {
                    <button type="button" class="chit-line" [class.struck]="ln.done" (click)="toggleItemDone(k.id, $index)">
                      <span>{{ ln.done ? '[Done] ' : '[ ] ' }}{{ ln.label }}</span>
                    </button>
                  }
                </div>

                <div class="chit-foot">
                  <span class="sync-tag" [class.ok]="k.synced">{{ k.synced ? 'Cloud Synced' : 'Saved Offline' }}</span>
                  <button type="button" class="bump-btn" (click)="bumpTicket(k.id)">Order Ready</button>
                </div>
              </article>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .pos-shell, .box, .chit-lines { display: flex; flex-direction: column; gap: 12px; }
      .pos-bar, .bill-row, .chit-head, .chit-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pills, .table-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
      .pos-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .pos-grid { grid-template-columns: 1.05fr 1.15fr; } }
      .box { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; }
      .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .wifi-btn, .t-btn, .q-btn, .btn-solid, .undo-btn, .bump-btn { height: 34px; padding: 0 12px; border: 1px solid var(--rule-strong); border-radius: 4px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); }
      .wifi-btn { border-color: var(--accent); color: var(--accent); }
      .wifi-btn.off, .undo-btn { border-color: #b45309; color: #b45309; }
      .t-btn.on, .btn-solid, .bump-btn { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .bump-btn:hover, .btn-solid:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
      .q-btn { height: 26px; width: 26px; padding: 0; }
      .menu-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
      .m-card { padding: 10px 12px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); display: flex; justify-content: space-between; font-size: 13px; color: var(--fg); }
      .m-card:hover { border-color: var(--accent); }
      .total-row { padding-top: 8px; border-top: 1px solid var(--rule); }
      .chit-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 10px; }
      .chit { background: var(--bg); border: 1px solid var(--rule-strong); border-top: 3px solid var(--accent); border-radius: 6px; padding: 12px; display: flex; flex-direction: column; gap: 10px; animation: popIn 0.25s var(--ease); }
      .chit.warn { border-top-color: #b45309; }
      .chit.crit { border-top-color: #b91c1c; }
      .src-tag { font-family: var(--mono); font-size: 10px; padding: 2px 6px; border-radius: 4px; background: var(--bg-alt); border: 1px solid var(--rule); color: var(--fg-soft); }
      .chit-line { text-align: left; font-size: 13px; padding: 6px 8px; border-radius: 4px; background: var(--bg-alt); color: var(--fg); font-family: var(--mono); font-size: 11.5px; }
      .chit-line.struck { opacity: 0.48; text-decoration: line-through; }
      .sync-tag { font-family: var(--mono); font-size: 10.5px; color: #b45309; }
      .sync-tag.ok { color: var(--accent); }
      .kds-empty { padding: 24px; text-align: center; font-size: 13px; color: var(--fg-soft); border: 1px dashed var(--rule-strong); border-radius: 4px; }
      .badge { font-family: var(--mono); font-size: 10.5px; padding: 3px 8px; border-radius: 4px; border: 1px solid var(--rule-strong); background: var(--bg); }
      .muted { font-size: 12px; color: var(--fg-soft); }
      @media (max-width: 480px) { .menu-grid { grid-template-columns: 1fr; } .box { padding: 12px; } }
    `,
  ],
})
export class AppPosComponent implements OnInit, OnDestroy {
  protected readonly menu = MENU;
  protected readonly tables = ['Table 1', 'Table 2', 'Takeaway', 'Online Order'];
  protected readonly selectedTable = signal('Table 1');
  protected readonly wifiOn = signal(false);
  protected readonly posErr = signal('');
  protected readonly lastBumped = signal<KotTicket | null>(null);

  protected readonly cart = signal<CartRow[]>([{ item: MENU[0], qty: 2 }, { item: MENU[1], qty: 1 }]);
  protected readonly tickets = signal<KotTicket[]>([
    {
      id: 301, source: 'Dine-In', table: 'Table 2',
      lines: [{ label: '2x Masala Dosa', done: true }, { label: '2x Filter Coffee', done: false }],
      total: 325, elapsedSec: 152, ready: false, synced: false,
    },
    {
      id: 302, source: 'Online', table: 'Order #884',
      lines: [{ label: '1x Paneer Wrap', done: false }, { label: '1x Fresh Lime', done: false }],
      total: 200, elapsedSec: 255, ready: false, synced: true,
    },
  ]);

  protected readonly grandTotal = computed(() =>
    Math.round(this.cart().reduce((s, r) => s + r.item.price * r.qty, 0) * 1.05),
  );
  protected readonly activeTickets = computed(() => this.tickets().filter((t) => !t.ready));
  protected readonly offlineCount = computed(() => this.tickets().filter((t) => !t.synced).length);

  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.timer = setInterval(() => {
      this.tickets.update((list) =>
        list.map((k) => (!k.ready ? { ...k, elapsedSec: k.elapsedSec + 1 } : k)),
      );
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timer !== null) clearInterval(this.timer);
  }

  protected fmtTime(sec: number): string {
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }

  protected addItem(item: MenuItem): void {
    this.posErr.set('');
    this.cart.update((rows) => {
      const hit = rows.find((r) => r.item.id === item.id);
      return hit ? rows.map((r) => (r.item.id === item.id ? { ...r, qty: r.qty + 1 } : r)) : [...rows, { item, qty: 1 }];
    });
  }

  protected adjustQty(id: string, delta: number): void {
    this.cart.update((rows) =>
      rows.map((r) => (r.item.id === id ? { ...r, qty: r.qty + delta } : r)).filter((r) => r.qty > 0),
    );
  }

  protected placeKot(): void {
    this.posErr.set('');
    if (this.cart().length === 0) {
      this.posErr.set('Add at least one food item before sending an order.');
      return;
    }
    const tbl = this.selectedTable();
    const source: KotTicket['source'] = tbl === 'Takeaway' ? 'Takeaway' : tbl === 'Online Order' ? 'Online' : 'Dine-In';
    const id = 301 + this.tickets().length;
    const lines = this.cart().map((r) => ({ label: `${r.qty}x ${r.item.name}`, done: false }));
    this.tickets.update((list) => [
      { id, source, table: tbl, lines, total: this.grandTotal(), elapsedSec: 0, ready: false, synced: this.wifiOn() },
      ...list,
    ]);
    this.cart.set([]);
  }

  protected toggleWifi(): void {
    this.posErr.set('');
    const next = !this.wifiOn();
    this.wifiOn.set(next);
    if (next) this.syncQueue();
  }

  protected syncQueue(): void {
    if (!this.wifiOn()) {
      this.posErr.set('Turn Wi-Fi Online before syncing waiting offline orders.');
      return;
    }
    this.tickets.update((list) => list.map((k) => ({ ...k, synced: true })));
  }

  protected toggleItemDone(ticketId: number, idx: number): void {
    this.tickets.update((list) =>
      list.map((k) =>
        k.id === ticketId ? { ...k, lines: k.lines.map((ln, i) => (i === idx ? { ...ln, done: !ln.done } : ln)) } : k,
      ),
    );
  }

  protected bumpTicket(id: number): void {
    const target = this.tickets().find((k) => k.id === id) ?? null;
    if (target) this.lastBumped.set(target);
    this.tickets.update((list) => list.map((k) => (k.id === id ? { ...k, ready: true } : k)));
  }

  protected recallLast(): void {
    const prev = this.lastBumped();
    if (!prev) return;
    this.tickets.update((list) => list.map((k) => (k.id === prev.id ? { ...k, ready: false } : k)));
    this.lastBumped.set(null);
  }
}
