import {
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { PROJECTS_LIST } from '../../data/portfolio.data';
import { HL7_SAMPLES, PROJECT_DEMO_META } from '../../data/project-demos.data';

interface PosOrder {
  id: number;
  summary: string;
  total: number;
  status: 'QUEUED_OFFLINE' | 'SYNCED';
}

interface ShipmentItem {
  id: string;
  mode: string;
  route: string;
  stageIdx: number;
}

const POS_CATALOG = [
  { name: 'Filter Coffee', price: 45 },
  { name: 'Masala Dosa', price: 110 },
  { name: 'Veg Pulao', price: 160 },
  { name: 'Fresh Lime', price: 50 },
];

const SHIPMENT_STAGES = ['Booked', 'Customs Cleared', 'In Transit', 'Delivered'];

const ROLE_CONFIGS = {
  ADMIN: {
    label: 'Super Admin',
    scopes: ['Market Pricing', 'Settlement Approval', 'Audit Export', 'User Limits'],
    canEdit: true,
    canExport: true,
  },
  MANAGER: {
    label: 'Ops Manager',
    scopes: ['Settlement Approval', 'Audit Export', 'Desk Monitoring'],
    canEdit: false,
    canExport: true,
  },
  AUDITOR: {
    label: 'Read Auditor',
    scopes: ['Read-Only Ledger', 'Audit Export'],
    canEdit: false,
    canExport: true,
  },
} as const;

@Component({
  selector: 'app-project-demo',
  template: `
    <div
      class="backdrop"
      (click)="onBackdrop($event)"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-title"
    >
      <div class="demo-card">
        <header class="demo-head">
          <div>
            <span class="kicker">
              PROJECT {{ project()?.index }} &middot; CONCEPT SANDBOX (SYNTHETIC DATA ONLY)
            </span>
            <h3 id="demo-title" class="demo-title">{{ project()?.title }}</h3>
            <p class="demo-stack">{{ project()?.stack }}</p>
          </div>
          <div class="head-nav">
            <button type="button" class="nav-sq" aria-label="Previous project" (click)="step(-1)">
              &larr;
            </button>
            <button type="button" class="nav-sq" aria-label="Next project" (click)="step(1)">
              &rarr;
            </button>
            <button type="button" class="nav-sq" aria-label="Close demo" (click)="closed.emit()">
              &times;
            </button>
          </div>
        </header>

        <div class="demo-tabs">
          <button
            type="button"
            class="dtab"
            [class.on]="mode() === 'sandbox'"
            (click)="mode.set('sandbox')"
          >
            Interactive Demo &middot; {{ meta()?.sandboxLabel }}
          </button>
          <button
            type="button"
            class="dtab"
            [class.on]="mode() === 'arch'"
            (click)="mode.set('arch')"
          >
            Architecture &amp; Flow
          </button>
        </div>

        @if (mode() === 'arch') {
          <div class="demo-body">
            <p class="sub-note">{{ meta()?.overview }}</p>
            <div class="arch-grid">
              @for (node of meta()?.nodes ?? []; track node.id) {
                <button
                  type="button"
                  class="arch-node"
                  [class.on]="selectedNodeId() === node.id"
                  (click)="selectedNodeId.set(node.id)"
                >
                  <span class="mono-sm">{{ node.layer }}</span>
                  <strong>{{ node.title }}</strong>
                  <span>{{ node.summary }}</span>
                </button>
              }
            </div>
            @if (activeNode(); as node) {
              <div class="panel-box">
                <span class="mono-sm">SAMPLE SANITIZED PAYLOAD // {{ node.layer }}</span>
                <pre class="mono-pre">{{ node.payload }}</pre>
              </div>
            }
          </div>
        } @else {
          <div class="demo-body">
            @switch (projectIndex()) {
              @case ('01') {
                <div class="row-actions">
                  <button type="button" class="chip-btn" (click)="loadHl7('ADT')">Load ADT^A01</button>
                  <button type="button" class="chip-btn" (click)="loadHl7('DFT')">Load DFT^P03</button>
                  <button type="button" class="chip-btn accent" (click)="advanceClaim()">
                    Status: {{ claimStage() }} (Advance)
                  </button>
                </div>
                <div class="grid-2">
                  <div class="panel-box">
                    <span class="mono-sm">RAW SYNTHETIC HL7 STREAM (EDITABLE)</span>
                    <textarea
                      class="code-input"
                      rows="5"
                      [value]="hl7Raw()"
                      (input)="hl7Raw.set(readVal($event))"
                    ></textarea>
                  </div>
                  <div class="panel-box">
                    <span class="mono-sm">PARSED STRUCTURED CLAIM JSON</span>
                    <pre class="mono-pre">{{ parsedHl7Json() }}</pre>
                  </div>
                </div>
              }

              @case ('02') {
                <div class="row-actions">
                  <button
                    type="button"
                    class="chip-btn"
                    [class.accent]="!posOnline()"
                    (click)="posOnline.set(!posOnline())"
                  >
                    Network: {{ posOnline() ? 'Online' : 'Offline Mode' }}
                  </button>
                  <button type="button" class="chip-btn" (click)="syncOfflineOrders()">
                    Sync Offline Queue ({{ offlineQueueCount() }})
                  </button>
                </div>
                <div class="grid-2">
                  <div class="panel-box">
                    <span class="mono-sm">POS ITEM CATALOG (TAP TO ADD)</span>
                    <div class="catalog-grid">
                      @for (p of posCatalog; track p.name) {
                        <button type="button" class="chip-btn" (click)="addPosItem(p)">
                          + {{ p.name }} (&#8377;{{ p.price }})
                        </button>
                      }
                    </div>
                    <p class="sub-note">
                      Cart: {{ posCartText() || 'Empty' }} &middot; Total: &#8377;{{ posCartTotal() }}
                    </p>
                    <button
                      type="button"
                      class="btn-solid-sm"
                      [disabled]="posCartTotal() === 0"
                      (click)="submitPosOrder()"
                    >
                      Generate KOT &amp; Save
                    </button>
                  </div>
                  <div class="panel-box">
                    <span class="mono-sm">LOCAL QUEUE / SYNC LOG</span>
                    @for (o of posOrders(); track o.id) {
                      <div class="list-row">
                        <span>KOT #{{ o.id }} &middot; {{ o.summary }}</span>
                        <span class="mono-sm">{{ o.status }}</span>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('03') {
                <div class="row-actions">
                  @for (s of shipments(); track s.id; let i = $index) {
                    <button
                      type="button"
                      class="chip-btn"
                      [class.accent]="activeShipIdx() === i"
                      (click)="activeShipIdx.set(i)"
                    >
                      {{ s.id }} ({{ s.mode }})
                    </button>
                  }
                </div>
                @if (activeShipment(); as sh) {
                  <div class="panel-box">
                    <div class="list-row">
                      <strong>{{ sh.id }} &middot; {{ sh.route }}</strong>
                      <button type="button" class="chip-btn accent" (click)="advanceShipment()">
                        Advance Milestone &rarr;
                      </button>
                    </div>
                    <div class="stage-track">
                      @for (st of shipStages; track st; let idx = $index) {
                        <div class="stage-step" [class.on]="idx <= sh.stageIdx">
                          <i></i><span>{{ st }}</span>
                        </div>
                      }
                    </div>
                    <pre class="mono-pre">{{ shipmentRestJson() }}</pre>
                  </div>
                }
              }

              @case ('04') {
                <div class="row-actions">
                  <button
                    type="button"
                    class="chip-btn"
                    [class.accent]="rbacRole() === 'ADMIN'"
                    (click)="rbacRole.set('ADMIN')"
                  >
                    Super Admin
                  </button>
                  <button
                    type="button"
                    class="chip-btn"
                    [class.accent]="rbacRole() === 'MANAGER'"
                    (click)="rbacRole.set('MANAGER')"
                  >
                    Ops Manager
                  </button>
                  <button
                    type="button"
                    class="chip-btn"
                    [class.accent]="rbacRole() === 'AUDITOR'"
                    (click)="rbacRole.set('AUDITOR')"
                  >
                    Read Auditor
                  </button>
                </div>
                <div class="grid-2">
                  <div class="panel-box">
                    <span class="mono-sm">ACTIVE ROLE SCOPES ({{ roleSpec().label }})</span>
                    <div class="tag-wrap">
                      @for (sc of roleSpec().scopes; track sc) {
                        <span class="badge">{{ sc }}</span>
                      }
                    </div>
                    <p class="sub-note">
                      Guard Check: Edit Market = {{ roleSpec().canEdit ? 'GRANTED' : 'BLOCKED (403)' }}
                    </p>
                  </div>
                  <div class="panel-box">
                    <span class="mono-sm">PROTECTED DASHBOARD ACTIONS</span>
                    <div class="row-actions">
                      <button
                        type="button"
                        class="chip-btn"
                        [disabled]="!roleSpec().canEdit"
                        (click)="rbacMsg.set('Sample threshold limit updated cleanly.')"
                      >
                        Update Exposure Cap
                      </button>
                      <button
                        type="button"
                        class="chip-btn"
                        [disabled]="!roleSpec().canExport"
                        (click)="rbacMsg.set('Audit CSV prepared for synthetic ledger.')"
                      >
                        Export Audit Summary
                      </button>
                    </div>
                    <p class="sub-note">{{ rbacMsg() }}</p>
                  </div>
                </div>
              }

              @case ('05') {
                <div class="grid-2">
                  <div class="panel-box">
                    <span class="mono-sm">MOBILE BUILDER CONTROLS</span>
                    <label class="field-sm">
                      <span>Role Headline</span>
                      <input
                        type="text"
                        [value]="cvHeadline()"
                        (input)="cvHeadline.set(readVal($event))"
                      />
                    </label>
                    <div class="row-actions">
                      <button
                        type="button"
                        class="chip-btn"
                        [class.accent]="cvTemplate() === 'editorial'"
                        (click)="cvTemplate.set('editorial')"
                      >
                        Editorial Layout
                      </button>
                      <button
                        type="button"
                        class="chip-btn"
                        [class.accent]="cvTemplate() === 'compact'"
                        (click)="cvTemplate.set('compact')"
                      >
                        Compact Two-Col
                      </button>
                    </div>
                  </div>
                  <div class="phone-frame" [class.compact]="cvTemplate() === 'compact'">
                    <span class="mono-sm">FLUTTER PDF PREVIEW</span>
                    <strong class="cv-name">J. Doe (Sample Profile)</strong>
                    <span class="cv-role">{{ cvHeadline() }}</span>
                    <div class="cv-bar"></div>
                    <span class="mono-sm">EXPERIENCE &middot; PYTHON · ANGULAR · FLUTTER</span>
                    <span class="cv-line">Delivered REST microservices and mobile releases.</span>
                  </div>
                </div>
              }

              @case ('06') {
                <div class="grid-2">
                  <div class="panel-box">
                    <span class="mono-sm">1. UNLOCK LOCAL VAULT (DEMO PIN: 1234)</span>
                    <div class="row-actions">
                      <input
                        type="password"
                        class="pin-input"
                        maxlength="6"
                        placeholder="PIN 1234"
                        [value]="vaultPin()"
                        (input)="vaultPin.set(readVal($event))"
                      />
                      <button type="button" class="chip-btn accent" (click)="unlockVault()">
                        {{ vaultUnlocked() ? 'Unlocked ✓' : 'Unlock Vault' }}
                      </button>
                    </div>
                    <label class="field-sm">
                      <span>2. Live Web Crypto AES-GCM Encryption Test</span>
                      <input
                        type="text"
                        [value]="vaultPlain()"
                        (input)="encryptSample(readVal($event))"
                      />
                    </label>
                  </div>
                  <div class="panel-box">
                    <span class="mono-sm">ENCRYPTED PAYLOAD OUTPUT</span>
                    <pre class="mono-pre">{{ vaultCipherText() }}</pre>
                    <p class="sub-note">
                      Vault status:
                      {{ vaultUnlocked() ? 'Demo Key: sk_demo_9f41... (synthetic)' : 'Locked (enter 1234)' }}
                    </p>
                  </div>
                </div>
              }

              @case ('07') {
                <div class="grid-2">
                  <div class="panel-box">
                    <span class="mono-sm">AUTO-SCROLL CONTROLS</span>
                    <div class="row-actions">
                      <button type="button" class="chip-btn accent" (click)="toggleScrollPlay()">
                        {{ scrollPlaying() ? 'Pause' : 'Play Scroll' }}
                      </button>
                      <button type="button" class="chip-btn" (click)="resetAutoScroll()">
                        Reset Top
                      </button>
                    </div>
                    <label class="field-sm">
                      <span>Scroll Velocity ({{ scrollSpeed() }}x)</span>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        step="0.5"
                        [value]="scrollSpeed()"
                        (input)="scrollSpeed.set(+readVal($event))"
                      />
                    </label>
                  </div>
                  <div #scrollBox class="scroll-viewport">
                    <span class="mono-sm">HANDS-FREE READER PREVIEW</span>
                    @for (para of scrollParagraphs; track $index) {
                      <p>{{ para }}</p>
                    }
                  </div>
                </div>
              }
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 130;
        background: rgba(15, 15, 14, 0.62);
        backdrop-filter: blur(5px);
        display: grid;
        place-items: center;
        padding: 16px;
      }

      .demo-card {
        width: min(860px, 100%);
        max-height: 90vh;
        overflow-y: auto;
        background: var(--bg);
        color: var(--fg);
        border: 1px solid var(--rule-strong);
        border-radius: 5px;
        padding: clamp(18px, 3vw, 28px);
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .demo-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
      }

      .demo-title {
        font-size: clamp(20px, 3vw, 28px);
        font-weight: 500;
        letter-spacing: -0.025em;
        margin-top: 4px;
      }

      .demo-stack {
        font-family: var(--mono);
        font-size: 11.5px;
        color: var(--fg-soft);
        margin-top: 4px;
      }

      .head-nav {
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }

      .nav-sq {
        width: 34px;
        height: 34px;
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        display: grid;
        place-items: center;
        color: var(--fg);
      }

      .nav-sq:hover {
        border-color: var(--accent);
        color: var(--accent);
      }

      .demo-tabs {
        display: flex;
        gap: 20px;
        border-bottom: 1px solid var(--rule);
      }

      .dtab {
        position: relative;
        padding: 10px 2px;
        font-family: var(--mono);
        font-size: 11.5px;
        color: var(--fg-faint);
      }

      .dtab.on {
        color: var(--fg);
      }

      .dtab.on::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: -1px;
        height: 2px;
        background: var(--accent);
      }

      .demo-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .grid-2 {
        display: grid;
        grid-template-columns: 1fr;
        gap: 14px;
      }

      .arch-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 10px;
      }

      @media (min-width: 720px) {
        .grid-2 {
          grid-template-columns: 1fr 1fr;
        }
      }

      .panel-box,
      .arch-node {
        text-align: left;
        padding: 14px;
        background: var(--bg-alt);
        border: 1px solid var(--rule);
        border-radius: 4px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .arch-node.on {
        border-color: var(--accent);
      }

      .mono-sm {
        font-family: var(--mono);
        font-size: 10.5px;
        letter-spacing: 0.05em;
        color: var(--accent);
      }

      .sub-note {
        font-size: 13px;
        color: var(--fg-soft);
      }

      .row-actions,
      .tag-wrap,
      .catalog-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .chip-btn,
      .btn-solid-sm {
        height: 34px;
        padding: 0 12px;
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        background: var(--bg);
        font-family: var(--mono);
        font-size: 11px;
        color: var(--fg);
      }

      .chip-btn.accent,
      .btn-solid-sm {
        background: var(--fg);
        color: var(--bg);
        border-color: var(--fg);
      }

      .chip-btn:disabled,
      .btn-solid-sm:disabled {
        opacity: 0.45;
      }

      .mono-pre,
      .code-input {
        width: 100%;
        padding: 10px;
        font-family: var(--mono);
        font-size: 11.5px;
        line-height: 1.5;
        background: var(--bg);
        color: var(--fg);
        border: 1px solid var(--rule);
        border-radius: 3px;
        overflow-x: auto;
        white-space: pre-wrap;
      }

      .list-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        padding: 6px 0;
        border-bottom: 1px solid var(--rule);
      }

      .stage-track {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        margin: 8px 0;
      }

      .stage-step {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-family: var(--mono);
        font-size: 10.5px;
        color: var(--fg-faint);
      }

      .stage-step i {
        height: 3px;
        background: var(--rule);
      }

      .stage-step.on {
        color: var(--fg);
      }

      .stage-step.on i {
        background: var(--accent);
      }

      .badge {
        padding: 4px 8px;
        border: 1px solid var(--rule-strong);
        border-radius: 2px;
        font-family: var(--mono);
        font-size: 11px;
      }

      .field-sm {
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-size: 12px;
        color: var(--fg-soft);
      }

      .field-sm input[type='text'],
      .pin-input {
        height: 34px;
        padding: 0 10px;
        border: 1px solid var(--rule-strong);
        border-radius: 3px;
        background: var(--bg);
        color: var(--fg);
        font: inherit;
      }

      .phone-frame {
        border: 2px solid var(--rule-strong);
        border-radius: 14px;
        padding: 18px;
        background: var(--bg-alt);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .phone-frame.compact {
        gap: 4px;
      }

      .cv-name {
        font-size: 17px;
      }

      .cv-role {
        font-size: 13px;
        color: var(--accent);
      }

      .cv-bar {
        height: 1px;
        background: var(--rule-strong);
        margin: 4px 0;
      }

      .cv-line {
        font-size: 12.5px;
        color: var(--fg-soft);
      }

      .scroll-viewport {
        height: 190px;
        overflow-y: auto;
        padding: 14px;
        border: 2px solid var(--rule-strong);
        border-radius: 10px;
        background: var(--bg-alt);
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-size: 13px;
        color: var(--fg-soft);
      }
    `,
  ],
})
export class ProjectDemoComponent implements OnDestroy {
  readonly projectIndex = input.required<string>();
  readonly closed = output<void>();
  readonly selectIndex = output<string>();

  private readonly scrollBoxRef = viewChild<ElementRef<HTMLDivElement>>('scrollBox');

  protected readonly mode = signal<'sandbox' | 'arch'>('sandbox');
  protected readonly selectedNodeId = signal('');

  protected readonly project = computed(() =>
    PROJECTS_LIST.find((p) => p.index === this.projectIndex()),
  );
  protected readonly meta = computed(() => PROJECT_DEMO_META[this.projectIndex()]);
  protected readonly activeNode = computed(() => {
    const nodes = this.meta()?.nodes ?? [];
    return nodes.find((n) => n.id === this.selectedNodeId()) ?? nodes[0];
  });

  // 01 HL7 Sandbox
  protected readonly hl7Raw = signal(HL7_SAMPLES['ADT']);
  protected readonly claimStage = signal<'SUBMITTED' | 'VERIFIED' | 'PAID'>('SUBMITTED');
  protected readonly parsedHl7Json = computed(() => {
    const lines = this.hl7Raw().trim().split('\n');
    const getSeg = (tag: string) => lines.find((l) => l.startsWith(tag))?.split('|') ?? [];
    const msh = getSeg('MSH');
    const pid = getSeg('PID');
    const ft1 = getSeg('FT1');
    return JSON.stringify(
      {
        messageType: msh[8] || 'UNKNOWN',
        patientId: pid[3] || 'N/A',
        patientName: (pid[5] || '').replace('^', ', ') || 'N/A',
        procedureCode: ft1[7] || 'N/A',
        chargeAmount: ft1[11] || '0.00',
        claimStatus: this.claimStage(),
      },
      null,
      2,
    );
  });

  // 02 POS & Offline Sync
  protected readonly posCatalog = POS_CATALOG;
  protected readonly posOnline = signal(false);
  private readonly posCart = signal<{ name: string; price: number }[]>([]);
  protected readonly posOrders = signal<PosOrder[]>([
    { id: 101, summary: '2x Filter Coffee', total: 90, status: 'SYNCED' },
  ]);
  protected readonly posCartText = computed(() =>
    this.posCart()
      .map((i) => i.name)
      .join(', '),
  );
  protected readonly posCartTotal = computed(() =>
    this.posCart().reduce((sum, i) => sum + i.price, 0),
  );
  protected readonly offlineQueueCount = computed(
    () => this.posOrders().filter((o) => o.status === 'QUEUED_OFFLINE').length,
  );

  // 03 Shipment Tracker
  protected readonly shipStages = SHIPMENT_STAGES;
  protected readonly activeShipIdx = signal(0);
  protected readonly shipments = signal<ShipmentItem[]>([
    { id: 'DEMO-101', mode: 'Sea Freight', route: 'Chennai Port → Rotterdam', stageIdx: 1 },
    { id: 'DEMO-204', mode: 'Air Cargo', route: 'Bengaluru → Singapore', stageIdx: 2 },
  ]);
  protected readonly activeShipment = computed(
    () => this.shipments()[this.activeShipIdx()] ?? this.shipments()[0],
  );
  protected readonly shipmentRestJson = computed(() => {
    const s = this.activeShipment();
    return JSON.stringify(
      {
        trackingId: s.id,
        transport: s.mode,
        route: s.route,
        milestone: SHIPMENT_STAGES[s.stageIdx],
      },
      null,
      2,
    );
  });

  // 04 RBAC Dashboard
  protected readonly rbacRole = signal<'ADMIN' | 'MANAGER' | 'AUDITOR'>('ADMIN');
  protected readonly roleSpec = computed(() => ROLE_CONFIGS[this.rbacRole()]);
  protected readonly rbacMsg = signal('Select a role above to test guard permissions.');

  // 05 Resume Builder
  protected readonly cvHeadline = signal('Full-Stack Engineer (Python & Angular)');
  protected readonly cvTemplate = signal<'editorial' | 'compact'>('editorial');

  // 06 Vault Manager
  protected readonly vaultPin = signal('');
  protected readonly vaultUnlocked = signal(false);
  protected readonly vaultPlain = signal('demo-api-token-2026');
  protected readonly vaultCipherText = signal('Generating sample AES-GCM cipher...');

  // 07 Auto Scroll
  protected readonly scrollPlaying = signal(true);
  protected readonly scrollSpeed = signal(2);
  protected readonly scrollParagraphs = [
    '01. Smooth frame-synced viewport scrolling removes manual page-turning during talks.',
    '02. Velocity slider lets presenters adjust pacing between 1x and 5x in real time.',
    '03. Works smoothly on long-form technical notes, scripts, and sheet music.',
    '04. Automatic loop option wraps back to the top once playback reaches the bottom.',
    '05. Built with lightweight loop controls so touch gestures remain responsive.',
    '06. End of sample reader script — resets smoothly when restarted.',
  ];
  private scrollRafId: number | null = null;
  private scrollAccum = 0;

  constructor(private readonly ngZone: NgZone) {
    effect(() => {
      const idx = this.projectIndex();
      this.mode.set('sandbox');
      this.selectedNodeId.set(PROJECT_DEMO_META[idx]?.nodes[0]?.id ?? '');
      if (idx === '06') {
        this.encryptSample(this.vaultPlain());
      }
      if (idx === '07') {
        this.startAutoScrollLoop();
      } else {
        this.stopAutoScrollLoop();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopAutoScrollLoop();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  protected readVal(e: Event): string {
    return (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) {
      this.closed.emit();
    }
  }

  protected step(dir: -1 | 1): void {
    const cur = PROJECTS_LIST.findIndex((p) => p.index === this.projectIndex());
    const next = (cur + dir + PROJECTS_LIST.length) % PROJECTS_LIST.length;
    this.selectIndex.emit(PROJECTS_LIST[next].index);
  }

  protected loadHl7(key: 'ADT' | 'DFT'): void {
    this.hl7Raw.set(HL7_SAMPLES[key]);
  }

  protected advanceClaim(): void {
    const order: ('SUBMITTED' | 'VERIFIED' | 'PAID')[] = ['SUBMITTED', 'VERIFIED', 'PAID'];
    const next = order[(order.indexOf(this.claimStage()) + 1) % order.length];
    this.claimStage.set(next);
  }

  protected addPosItem(item: { name: string; price: number }): void {
    this.posCart.update((list) => [...list, item]);
  }

  protected submitPosOrder(): void {
    const cart = this.posCart();
    if (!cart.length) return;
    const nextId = 101 + this.posOrders().length;
    this.posOrders.update((list) => [
      {
        id: nextId,
        summary: `${cart.length} item(s)`,
        total: this.posCartTotal(),
        status: this.posOnline() ? 'SYNCED' : 'QUEUED_OFFLINE',
      },
      ...list,
    ]);
    this.posCart.set([]);
  }

  protected syncOfflineOrders(): void {
    this.posOnline.set(true);
    this.posOrders.update((list) => list.map((o) => ({ ...o, status: 'SYNCED' })));
  }

  protected advanceShipment(): void {
    const idx = this.activeShipIdx();
    this.shipments.update((list) =>
      list.map((s, i) => (i === idx ? { ...s, stageIdx: (s.stageIdx + 1) % 4 } : s)),
    );
  }

  protected unlockVault(): void {
    this.vaultUnlocked.set(this.vaultPin().trim() === '1234');
  }

  protected async encryptSample(text: string): Promise<void> {
    this.vaultPlain.set(text);
    if (typeof crypto === 'undefined' || !crypto.subtle) {
      this.vaultCipherText.set(`AES-GCM(len=${text.length}) [browser WebCrypto unavailable]`);
      return;
    }
    try {
      const enc = new TextEncoder().encode(text);
      const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
        'encrypt',
      ]);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc);
      const hex = Array.from(new Uint8Array(buf))
        .slice(0, 18)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const ivHex = Array.from(iv)
        .slice(0, 6)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      this.vaultCipherText.set(`alg: AES-256-GCM\niv: ${ivHex}...\ncipher: ${hex}...`);
    } catch {
      this.vaultCipherText.set('AES-GCM preview unavailable in test context.');
    }
  }

  protected toggleScrollPlay(): void {
    this.scrollPlaying.update((v) => !v);
  }

  protected resetAutoScroll(): void {
    const el = this.scrollBoxRef()?.nativeElement;
    if (el) el.scrollTop = 0;
  }

  private startAutoScrollLoop(): void {
    this.stopAutoScrollLoop();
    if (typeof requestAnimationFrame === 'undefined') return;
    this.ngZone.runOutsideAngular(() => {
      const stepScroll = () => {
        if (this.scrollPlaying()) {
          const el = this.scrollBoxRef()?.nativeElement;
          if (el) {
            this.scrollAccum += this.scrollSpeed() * 0.35;
            if (this.scrollAccum >= 1) {
              const px = Math.floor(this.scrollAccum);
              this.scrollAccum -= px;
              el.scrollTop += px;
              if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
                el.scrollTop = 0;
              }
            }
          }
        }
        this.scrollRafId = requestAnimationFrame(stepScroll);
      };
      this.scrollRafId = requestAnimationFrame(stepScroll);
    });
  }

  private stopAutoScrollLoop(): void {
    if (this.scrollRafId !== null) {
      cancelAnimationFrame(this.scrollRafId);
      this.scrollRafId = null;
    }
  }
}
