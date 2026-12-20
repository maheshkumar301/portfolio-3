import { Component, computed, signal } from '@angular/core';

interface ShipmentRow {
  id: string;
  mode: 'Sea Freight' | 'Air Cargo';
  origin: string;
  hub: string;
  dest: string;
  eta: string;
  customsCleared: boolean;
  stageIdx: number;
  docs: string[];
}

const MILESTONES = ['Booked', 'At Port', 'Customs Cleared', 'In Transit', 'Delivered'];

@Component({
  selector: 'app-live-logistics',
  template: `
    <div class="log-shell">
      <div class="kpi-row">
        <div class="kpi"><span>ACTIVE SHIPMENTS</span><b class="num">{{ rows().length }}</b></div>
        <div class="kpi"><span>WAITING CUSTOMS</span><b class="num">{{ exceptionCount() }}</b></div>
        <div class="kpi"><span>SCHEDULE STATUS</span><b>On Track</b></div>
      </div>

      <div class="main-grid">
        <div class="box">
          <span class="lbl">SELECT SHIPMENT ({{ rows().length }})</span>
          @for (r of rows(); track r.id) {
            <button type="button" class="ship-row" [class.on]="selectedId() === r.id" [class.hold]="!r.customsCleared" (click)="selectedId.set(r.id); logErr.set('')">
              <div>
                <strong>{{ r.id }} · {{ r.mode }}</strong>
                <div class="muted">{{ r.origin }} &rarr; {{ r.dest }} · ETA {{ r.eta }}</div>
              </div>
              <span class="badge" [class.st-warn]="!r.customsCleared" [class.st-ok]="r.stageIdx === 4">
                {{ !r.customsCleared ? 'Needs Customs' : stages[r.stageIdx] }}
              </span>
            </button>
          }

          <span class="lbl">DISPATCH NEW CARGO</span>
          <div class="inline-form">
            <input type="text" placeholder="SHP-305" [value]="newId()" (input)="newId.set(val($event).toUpperCase()); logErr.set('')" />
            <input type="text" placeholder="Destination Port" [value]="newDest()" (input)="newDest.set(val($event)); logErr.set('')" />
            <button type="button" class="btn-solid" (click)="createShipment()">+ Dispatch</button>
          </div>
        </div>

        @if (activeShip(); as sh) {
          <div class="box">
            <div class="row-top">
              <strong>{{ sh.id }} · {{ sh.origin }} &rarr; {{ sh.dest }}</strong>
              <span class="badge st-ok">{{ sh.mode }}</span>
            </div>

            <div class="map-card">
              <svg class="route-svg" viewBox="0 0 600 135" aria-hidden="true">
                <path d="M70 92 Q 300 14 530 92" fill="none" stroke="var(--rule-strong)" stroke-width="2.5" stroke-dasharray="6 6" />
                <path class="arc-fill" d="M70 92 Q 300 14 530 92" fill="none" stroke="var(--accent)" stroke-width="3.5" [attr.stroke-dasharray]="arcLen() + ' 700'" />
                <circle cx="70" cy="92" r="6" fill="var(--accent)" />
                <circle cx="530" cy="92" r="6" [attr.fill]="sh.stageIdx >= 4 ? 'var(--accent)' : 'var(--rule-strong)'" />
                <g class="mover-g" [attr.transform]="'translate(' + mover().x + ',' + mover().y + ')'">
                  <circle r="14" fill="var(--bg)" stroke="var(--accent)" stroke-width="2.5" />
                  <circle r="5" fill="var(--accent)" />
                </g>
                <text x="70" y="118" text-anchor="middle" fill="var(--fg-soft)" font-size="11">{{ sh.origin }}</text>
                <text x="300" y="24" text-anchor="middle" fill="var(--fg-soft)" font-size="11">{{ sh.hub }}</text>
                <text x="530" y="118" text-anchor="middle" fill="var(--fg-soft)" font-size="11">{{ sh.dest }}</text>
              </svg>
            </div>

            <div class="timeline">
              @for (st of stages; track st; let i = $index) {
                <div class="node" [class.done]="i <= sh.stageIdx">
                  <i>{{ i + 1 }}</i>
                  <span>{{ st }}</span>
                </div>
              }
            </div>

            <div class="driver-panel">
              <div class="row-top">
                <label class="chk">
                  <input type="checkbox" [checked]="sh.customsCleared" (change)="toggleCustoms(sh.id)" />
                  <span>Customs Inspection Passed</span>
                </label>
                <div class="doc-pills">
                  @for (d of sh.docs; track d) {
                    <span class="doc-tag">{{ d }}</span>
                  }
                </div>
              </div>

              @if (logErr()) {
                <p class="err-box" role="alert">{{ logErr() }}</p>
              }

              @if (sh.stageIdx < 4) {
                <button type="button" class="btn-solid" (click)="scanNext(sh.id)">
                  Update Checkpoint &rarr; {{ stages[sh.stageIdx + 1] }}
                </button>
              } @else {
                <span class="badge st-ok">Delivered &amp; Signed</span>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .log-shell, .box, .driver-panel { display: flex; flex-direction: column; gap: 12px; }
      .kpi-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 10px; }
      .kpi, .box { padding: 14px 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; display: flex; flex-direction: column; gap: 6px; }
      .kpi span, .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .kpi b { font-size: 21px; font-weight: 500; }
      .main-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .main-grid { grid-template-columns: 0.9fr 1.3fr; } }
      .map-card, .driver-panel { padding: 12px; background: var(--bg); border: 1px solid var(--rule); border-radius: 6px; }
      .arc-fill, .mover-g { transition: all 0.5s var(--ease); }
      .ship-row { padding: 10px 12px; border: 1px solid var(--rule); border-radius: 4px; background: var(--bg); display: flex; justify-content: space-between; align-items: center; gap: 8px; text-align: left; }
      .ship-row.on { border-color: var(--accent); }
      .ship-row.hold { border-left: 3px solid #b45309; }
      .muted { font-size: 12px; color: var(--fg-soft); }
      .badge { font-family: var(--mono); font-size: 10px; padding: 3px 8px; border-radius: 4px; border: 1px solid var(--rule-strong); width: max-content; }
      .timeline { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
      .node { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; color: var(--fg-faint); text-align: center; }
      .node i { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-family: var(--mono); font-size: 10px; border: 1px solid var(--rule-strong); }
      .node.done { color: var(--fg); }
      .node.done i { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
      .inline-form, .row-top, .doc-pills { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; justify-content: space-between; }
      .inline-form input { flex: 1; min-width: 0; height: 34px; padding: 0 9px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; font-size: 12.5px; }
      .btn-solid { height: 36px; padding: 0 14px; border-radius: 4px; background: var(--fg); color: var(--bg); font-size: 12.5px; font-weight: 500; }
      .btn-solid:hover { background: var(--accent); color: #fff; }
      .doc-tag { font-family: var(--mono); font-size: 10px; padding: 3px 8px; border-radius: 4px; background: var(--bg-alt); border: 1px solid var(--rule); color: var(--fg-soft); }
      .route-svg { width: 100%; height: auto; }
      .chk { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--fg); cursor: pointer; }
      @media (max-width: 480px) { .inline-form { flex-direction: column; } .inline-form input, .inline-form .btn-solid { width: 100%; } .timeline { grid-template-columns: repeat(3, 1fr); } .box { padding: 12px; } }
    `,
  ],
})
export class AppLogisticsComponent {
  protected readonly stages = MILESTONES;
  protected readonly rows = signal<ShipmentRow[]>([
    { id: 'AIR-204', mode: 'Air Cargo', origin: 'Bengaluru', hub: 'Dubai DXB', dest: 'Singapore', eta: 'Today 18:40', customsCleared: false, stageIdx: 1, docs: ['Air Waybill', 'Packing List'] },
    { id: 'SHP-101', mode: 'Sea Freight', origin: 'Chennai Port', hub: 'Suez Hub', dest: 'Rotterdam', eta: 'Thu 09:00', customsCleared: true, stageIdx: 2, docs: ['Bill of Lading', 'Customs Pass'] },
  ]);
  protected readonly selectedId = signal('AIR-204');
  protected readonly newId = signal('');
  protected readonly newDest = signal('');
  protected readonly logErr = signal('');

  protected readonly exceptionCount = computed(() => this.rows().filter((r) => !r.customsCleared).length);
  protected readonly activeShip = computed(
    () => this.rows().find((r) => r.id === this.selectedId()) ?? this.rows()[0],
  );
  protected readonly arcLen = computed(() => 40 + (this.activeShip()?.stageIdx ?? 0) * 130);
  protected readonly mover = computed(() => {
    const pts = [
      { x: 70, y: 92 },
      { x: 155, y: 66 },
      { x: 300, y: 48 },
      { x: 430, y: 66 },
      { x: 530, y: 92 },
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
      this.logErr.set('Tracking ID must match format SHP-305 (3 letters, dash, 3 numbers).');
      return;
    }
    if (dest.length < 2) {
      this.logErr.set('Enter a destination port or city.');
      return;
    }
    this.rows.update((list) => [
      { id, mode: 'Air Cargo', origin: 'Chennai Hub', hub: 'Transit Hub', dest, eta: 'Tomorrow', customsCleared: false, stageIdx: 0, docs: ['Booking Slip'] },
      ...list,
    ]);
    this.selectedId.set(id);
    this.newId.set('');
    this.newDest.set('');
  }

  protected toggleCustoms(id: string): void {
    this.logErr.set('');
    this.rows.update((list) => list.map((r) => (r.id === id ? { ...r, customsCleared: !r.customsCleared } : r)));
  }

  protected scanNext(id: string): void {
    this.logErr.set('');
    const ship = this.rows().find((r) => r.id === id);
    if (!ship || ship.stageIdx >= 4) return;
    if (ship.stageIdx >= 1 && !ship.customsCleared) {
      this.logErr.set('Check "Customs Inspection Passed" before moving past the port.');
      return;
    }
    this.rows.update((list) => list.map((r) => (r.id === id ? { ...r, stageIdx: r.stageIdx + 1 } : r)));
  }
}
