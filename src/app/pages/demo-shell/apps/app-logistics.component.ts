import { Component, computed, signal } from '@angular/core';

interface ShipmentRow {
  id: string;
  mode: 'Sea Freight' | 'Air Cargo';
  icon: string;
  origin: string;
  hub: string;
  dest: string;
  customsCleared: boolean;
  stageIdx: number;
}

const MILESTONES = ['1. Booked', '2. Customs Cleared', '3. In Transit', '4. Delivered'];

@Component({
  selector: 'app-live-logistics',
  template: `
    <div class="log-shell">
      <div class="main-grid">
        <div class="box">
          <span class="lbl">CONTROL TOWER SHIPMENTS ({{ rows().length }})</span>
          @for (r of rows(); track r.id) {
            <button type="button" class="ship-row" [class.on]="selectedId() === r.id" (click)="selectedId.set(r.id); logErr.set('')">
              <div>
                <strong>{{ r.icon }} {{ r.id }} &middot; {{ r.mode }}</strong>
                <div class="muted">{{ r.origin }} &rarr; {{ r.dest }}</div>
              </div>
              <span class="badge">{{ stages[r.stageIdx] }}</span>
            </button>
          }

          <span class="lbl">CREATE NEW SHIPMENT</span>
          <div class="inline-form">
            <input type="text" placeholder="SHP-305" [value]="newId()" (input)="newId.set(val($event).toUpperCase()); logErr.set('')" />
            <input type="text" placeholder="Destination Port" [value]="newDest()" (input)="newDest.set(val($event)); logErr.set('')" />
            <button type="button" class="btn-solid" (click)="createShipment()">+ Dispatch</button>
          </div>
        </div>

        @if (activeShip(); as sh) {
          <div class="box">
            <div class="row-top">
              <strong>{{ sh.icon }} {{ sh.id }} &middot; {{ sh.origin }} &rarr; {{ sh.dest }}</strong>
              <span class="badge ok">{{ stages[sh.stageIdx] }}</span>
            </div>

            <svg class="route-svg" viewBox="0 0 600 130" aria-hidden="true">
              <path d="M70 88 Q 300 12 530 88" fill="none" stroke="var(--rule-strong)" stroke-width="3" stroke-dasharray="6 6" />
              <path class="arc-fill" d="M70 88 Q 300 12 530 88" fill="none" stroke="var(--accent)" stroke-width="3.5" [attr.stroke-dasharray]="arcLen() + ' 700'" />
              <circle cx="70" cy="88" r="7" fill="var(--accent)" />
              <circle cx="530" cy="88" r="7" [attr.fill]="sh.stageIdx >= 3 ? 'var(--accent)' : 'var(--rule-strong)'" />
              <g class="mover-g" [attr.transform]="'translate(' + mover().x + ',' + mover().y + ')'">
                <circle r="19" fill="none" stroke="var(--accent)" stroke-width="1.5" opacity="0.45" class="radar-ring" />
                <circle r="15" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
                <text y="5" text-anchor="middle" font-size="14">{{ sh.icon }}</text>
              </g>
              <text x="70" y="114" text-anchor="middle" fill="var(--fg-soft)" font-size="11">{{ sh.origin }}</text>
              <text x="300" y="24" text-anchor="middle" fill="var(--fg-soft)" font-size="11">{{ sh.hub }}</text>
              <text x="530" y="114" text-anchor="middle" fill="var(--fg-soft)" font-size="11">{{ sh.dest }}</text>
            </svg>

            <div class="driver-box">
              <span class="lbl">DRIVER FLUTTER MOBILE SCANNER TWIN</span>
              <label class="chk">
                <input type="checkbox" [checked]="sh.customsCleared" (change)="toggleCustoms(sh.id)" />
                <span>Customs Export Inspection Passed</span>
              </label>

              @if (logErr()) {
                <p class="err-box" role="alert">{{ logErr() }}</p>
              }

              @if (sh.stageIdx < 3) {
                <button type="button" class="btn-solid" (click)="scanNext(sh.id)">
                  Mobile Scan: Advance to {{ stages[sh.stageIdx + 1] }} &rarr;
                </button>
              } @else {
                <span class="badge ok">✓ Delivered &amp; Signed</span>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .log-shell, .box, .driver-box { display: flex; flex-direction: column; gap: 12px; }
      .main-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .main-grid { grid-template-columns: 0.95fr 1.25fr; } }
      .box { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); }
      .driver-box { padding: 14px; background: var(--bg); border: 1px solid var(--rule-strong); border-radius: 10px; }
      .arc-fill { transition: stroke-dasharray 0.55s var(--ease); }
      .mover-g { transition: transform 0.55s var(--ease); }
      .radar-ring { animation: pulseSoft 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
      .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .ship-row { padding: 10px 12px; border: 1px solid var(--rule); border-radius: 4px; background: var(--bg); display: flex; justify-content: space-between; align-items: center; gap: 10px; text-align: left; }
      .ship-row.on { border-color: var(--accent); }
      .muted { font-size: 12px; color: var(--fg-soft); }
      .badge { font-family: var(--mono); font-size: 10.5px; padding: 3px 8px; border-radius: 99px; border: 1px solid var(--rule-strong); }
      .badge.ok { border-color: var(--accent); color: var(--accent); }
      .inline-form { display: flex; gap: 6px; flex-wrap: wrap; }
      .inline-form input { flex: 1; min-width: 0; height: 34px; padding: 0 9px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; font-size: 12.5px; }
      .btn-solid { height: 34px; padding: 0 14px; border-radius: 4px; background: var(--fg); color: var(--bg); font-size: 12.5px; font-weight: 500; }
      .row-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .route-svg { width: 100%; height: auto; }
      .chk { display: flex; align-items: center; gap: 6px; font-size: 12.5px; cursor: pointer; }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; animation: shakeX 0.3s ease; }
      @media (max-width: 480px) { .inline-form { flex-direction: column; } .inline-form input, .inline-form .btn-solid { width: 100%; } .box, .driver-box { padding: 12px; } }
    `,
  ],
})
export class AppLogisticsComponent {
  protected readonly stages = MILESTONES;
  protected readonly rows = signal<ShipmentRow[]>([
    { id: 'SHP-101', mode: 'Sea Freight', icon: '🚢', origin: 'Chennai Port', hub: 'Suez Hub', dest: 'Rotterdam', customsCleared: true, stageIdx: 1 },
    { id: 'AIR-204', mode: 'Air Cargo', icon: '✈️', origin: 'Bengaluru', hub: 'Dubai DXB', dest: 'Singapore', customsCleared: false, stageIdx: 0 },
  ]);
  protected readonly selectedId = signal('SHP-101');
  protected readonly newId = signal('');
  protected readonly newDest = signal('');
  protected readonly logErr = signal('');

  protected readonly activeShip = computed(
    () => this.rows().find((r) => r.id === this.selectedId()) ?? this.rows()[0],
  );
  protected readonly arcLen = computed(() => 40 + (this.activeShip()?.stageIdx ?? 0) * 165);
  protected readonly mover = computed(() => {
    const pts = [
      { x: 70, y: 88 },
      { x: 185, y: 58 },
      { x: 380, y: 52 },
      { x: 530, y: 88 },
    ];
    return pts[this.activeShip()?.stageIdx ?? 0] ?? pts[0];
  });

  protected val(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected createShipment(): void {
    this.logErr.set('');
    const id = this.newId().trim();
    const dest = this.newDest().trim();
    if (!/^[A-Z]{3}-\d{3}$/.test(id)) {
      this.logErr.set('Validation: Tracking ID must match format SHP-305 (3 letters, dash, 3 digits).');
      return;
    }
    if (dest.length < 2) {
      this.logErr.set('Validation: Enter a valid destination port or airport.');
      return;
    }
    this.rows.update((list) => [
      { id, mode: 'Air Cargo', icon: '✈️', origin: 'Chennai Hub', hub: 'Transit Hub', dest, customsCleared: false, stageIdx: 0 },
      ...list,
    ]);
    this.selectedId.set(id);
    this.newId.set('');
    this.newDest.set('');
  }

  protected toggleCustoms(id: string): void {
    this.logErr.set('');
    this.rows.update((list) =>
      list.map((r) => (r.id === id ? { ...r, customsCleared: !r.customsCleared } : r)),
    );
  }

  protected scanNext(id: string): void {
    this.logErr.set('');
    const ship = this.rows().find((r) => r.id === id);
    if (!ship || ship.stageIdx >= 3) return;
    if (ship.stageIdx === 0 && !ship.customsCleared) {
      this.logErr.set('Blocked: Check "Customs Export Inspection Passed" before moving past Booked.');
      return;
    }
    this.rows.update((list) =>
      list.map((r) => (r.id === id ? { ...r, stageIdx: r.stageIdx + 1 } : r)),
    );
  }
}
