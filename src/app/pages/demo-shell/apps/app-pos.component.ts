import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';

interface MenuItem {
  id: string;
  icon: string;
  name: string;
  price: number;
}

interface CartRow {
  item: MenuItem;
  qty: number;
}

interface KotTicket {
  id: number;
  table: string;
  summary: string;
  total: number;
  elapsedSec: number;
  ready: boolean;
  synced: boolean;
}

const MENU: MenuItem[] = [
  { id: 'c1', icon: '☕', name: 'Filter Coffee', price: 45 },
  { id: 'c2', icon: '🥞', name: 'Masala Dosa', price: 110 },
  { id: 'c3', icon: '🍚', name: 'Veg Pulao', price: 160 },
  { id: 'c4', icon: '🌯', name: 'Paneer Wrap', price: 140 },
  { id: 'c5', icon: '🍋', name: 'Fresh Lime', price: 50 },
  { id: 'c6', icon: '🥯', name: 'Idli Vada', price: 85 },
];

@Component({
  selector: 'app-live-pos',
  template: `
    <div class="pos-shell">
      <div class="pos-bar">
        <button type="button" class="wifi-btn" [class.off]="!wifiOn()" (click)="toggleWifi()">
          {{ wifiOn() ? '📶 Wi-Fi Connected · Live Cloud Sync' : '📵 Wi-Fi Offline · Local Storage Queue' }}
        </button>
        <div class="pills">
          @if (offlineCount() > 0) {
            <button type="button" class="btn-solid" (click)="syncQueue()">
              Sync {{ offlineCount() }} Offline KOT(s) &rarr;
            </button>
          }
          <span class="badge">Active Tables: {{ occupiedTablesCount() }}/4</span>
        </div>
      </div>

      <div class="sync-visual">
        <div class="node"><span>🖥️</span><b>Cashier</b></div>
        <div class="pipe" [class.live]="wifiOn()"><i></i></div>
        <div class="node">
          <span class="pulse-ico">{{ wifiOn() ? '☁️' : '💾' }}</span>
          <b>{{ wifiOn() ? 'Cloud Synced' : 'Local Box' }}</b>
        </div>
        <div class="pipe live"><i></i></div>
        <div class="node"><span>🍳</span><b>Kitchen</b></div>
      </div>

      @if (posErr()) {
        <p class="err-box" role="alert">{{ posErr() }}</p>
      }

      <div class="pos-grid">
        <div class="box">
          <span class="lbl">1. SELECT TABLE</span>
          <div class="table-row">
            @for (t of tables; track t) {
              <button type="button" class="t-btn" [class.on]="selectedTable() === t" (click)="selectedTable.set(t); posErr.set('')">
                {{ t }}
              </button>
            }
          </div>

          <span class="lbl">2. TAP ITEMS TO BUILD ORDER ({{ selectedTable() }})</span>
          <div class="menu-grid">
            @for (m of menu; track m.id) {
              <button type="button" class="m-card" (click)="addItem(m)">
                <span>{{ m.icon }} {{ m.name }}</span>
                <b>&#8377;{{ m.price }}</b>
              </button>
            }
          </div>

          <span class="lbl">3. BILL &amp; RECEIPT</span>
          @for (row of cart(); track row.item.id) {
            <div class="bill-row">
              <span>{{ row.item.name }} &times; {{ row.qty }}</span>
              <div class="pills">
                <button type="button" class="q-btn" (click)="adjustQty(row.item.id, -1)">-</button>
                <button type="button" class="q-btn" (click)="adjustQty(row.item.id, 1)">+</button>
                <b>&#8377;{{ row.item.price * row.qty }}</b>
              </div>
            </div>
          }
          <div class="bill-row"><span>Subtotal + 5% GST</span><b>&#8377;{{ grandTotal() }}</b></div>
          <button type="button" class="btn-solid" (click)="placeKot()">Send Order &amp; Print KOT &rarr;</button>
        </div>

        <div class="box">
          <span class="lbl">LIVE KITCHEN DISPLAY (KDS) &amp; SYNC QUEUE</span>
          @for (k of tickets(); track k.id) {
            <div class="kds-card">
              <div class="bill-row">
                <strong>KOT #{{ k.id }} &middot; {{ k.table }}</strong>
                <span class="timer-pill">⏱ {{ fmtTime(k.elapsedSec) }}</span>
              </div>
              <p class="muted">{{ k.summary }} &middot; Total &#8377;{{ k.total }}</p>
              <div class="bill-row">
                <span class="badge" [class.ok]="k.synced" [class.wait]="!k.synced">
                  {{ k.synced ? '✓ Synced Cloud' : '⏳ Queued Offline' }}
                </span>
                <button type="button" class="q-btn wide" (click)="markReady(k.id)">
                  {{ k.ready ? '✓ Ready' : 'Mark Ready' }}
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .pos-shell, .box, .kds-card { display: flex; flex-direction: column; gap: 12px; }
      .pos-bar, .bill-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
      .pills, .table-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .pos-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .pos-grid { grid-template-columns: 1.15fr 1fr; } }
      .box, .kds-card { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); }
      .kds-card { background: var(--bg); gap: 8px; animation: popIn 0.3s var(--ease); }
      .sync-visual { display: grid; grid-template-columns: auto 1fr auto 1fr auto; align-items: center; gap: 8px; padding: 12px 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; }
      .sync-visual .node { display: flex; flex-direction: column; align-items: center; font-size: 11.5px; }
      .sync-visual .node span { font-size: 20px; }
      .sync-visual .pulse-ico { animation: pulseSoft 1.8s ease-in-out infinite; }
      .sync-visual .pipe { height: 3px; border-radius: 99px; background: var(--rule); overflow: hidden; }
      .sync-visual .pipe.live i { display: block; width: 45%; height: 100%; background: var(--accent); animation: slideFlow 1.2s linear infinite; }
      @keyframes slideFlow { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
      .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .wifi-btn, .t-btn, .q-btn, .btn-solid { height: 36px; padding: 0 13px; border: 1px solid var(--rule-strong); border-radius: 8px; font-family: var(--mono); font-size: 11px; background: var(--bg); color: var(--fg); transition: transform 0.15s ease; }
      .wifi-btn { border-color: var(--accent); color: var(--accent); }
      .wifi-btn.off { border-color: #b45309; color: #b45309; }
      .t-btn.on, .btn-solid { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .q-btn { height: 26px; width: 26px; padding: 0; }
      .q-btn.wide { width: auto; padding: 0 10px; }
      .menu-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
      @media (max-width: 480px) { .menu-grid { grid-template-columns: 1fr; } .sync-visual { padding: 10px; gap: 4px; } .sync-visual .node { font-size: 10px; } .box, .kds-card { padding: 12px; } }
      .m-card { padding: 11px; border: 1px solid var(--rule-strong); border-radius: 8px; background: var(--bg); display: flex; justify-content: space-between; font-size: 13px; transition: transform 0.15s ease, border-color 0.2s ease; }
      .m-card:hover { border-color: var(--accent); transform: translateY(-2px); }
      .m-card:active { transform: scale(0.97); }
      .badge, .timer-pill { font-family: var(--mono); font-size: 10.5px; padding: 3px 8px; border-radius: 99px; border: 1px solid var(--rule-strong); }
      .badge.ok { border-color: var(--accent); color: var(--accent); }
      .badge.wait { border-color: #b45309; color: #b45309; }
      .muted { font-size: 12.5px; color: var(--fg-soft); }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; background: var(--bg); animation: shakeX 0.3s ease; }
    `,
  ],
})
export class AppPosComponent implements OnInit, OnDestroy {
  protected readonly menu = MENU;
  protected readonly tables = ['Table 1', 'Table 2', 'Table 3', 'Takeaway'];
  protected readonly selectedTable = signal('Table 1');
  protected readonly wifiOn = signal(false);
  protected readonly posErr = signal('');

  protected readonly cart = signal<CartRow[]>([{ item: MENU[0], qty: 2 }]);
  protected readonly tickets = signal<KotTicket[]>([
    { id: 301, table: 'Table 2', summary: '2x Masala Dosa', total: 231, elapsedSec: 134, ready: false, synced: false },
  ]);

  protected readonly grandTotal = computed(() => {
    const sub = this.cart().reduce((s, r) => s + r.item.price * r.qty, 0);
    return Math.round(sub * 1.05);
  });
  protected readonly offlineCount = computed(() => this.tickets().filter((t) => !t.synced).length);
  protected readonly occupiedTablesCount = computed(
    () => new Set(this.tickets().filter((t) => !t.ready).map((t) => t.table)).size,
  );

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
      return hit
        ? rows.map((r) => (r.item.id === item.id ? { ...r, qty: r.qty + 1 } : r))
        : [...rows, { item, qty: 1 }];
    });
  }

  protected adjustQty(id: string, delta: number): void {
    this.cart.update((rows) =>
      rows
        .map((r) => (r.item.id === id ? { ...r, qty: r.qty + delta } : r))
        .filter((r) => r.qty > 0),
    );
  }

  protected placeKot(): void {
    this.posErr.set('');
    if (this.cart().length === 0) {
      this.posErr.set('Validation: Add at least one item before sending a Kitchen Order Ticket.');
      return;
    }
    const id = 301 + this.tickets().length;
    const summary = this.cart()
      .map((r) => `${r.qty}x ${r.item.name}`)
      .join(', ');
    this.tickets.update((list) => [
      {
        id,
        table: this.selectedTable(),
        summary,
        total: this.grandTotal(),
        elapsedSec: 0,
        ready: false,
        synced: this.wifiOn(),
      },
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
      this.posErr.set('Validation: Turn Wi-Fi Connected ON before syncing queued offline orders.');
      return;
    }
    this.tickets.update((list) => list.map((k) => ({ ...k, synced: true })));
  }

  protected markReady(id: number): void {
    this.tickets.update((list) => list.map((k) => (k.id === id ? { ...k, ready: true } : k)));
  }
}
