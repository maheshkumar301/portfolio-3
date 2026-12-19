import { Component, computed, signal } from '@angular/core';
import { HL7_SAMPLES } from '../../../data/project-demos.data';

interface ClinicVisit {
  id: string;
  cardId: string;
  patient: string;
  service: string;
  cpt: string;
  amount: number;
  stage: 0 | 1 | 2 | 3 | 4;
  insuranceVerified: boolean;
}

const STAGES = [
  { icon: '📅', title: '1. Check-In', desc: 'Confirm patient identity and active health plan.' },
  { icon: '📋', title: '2. Medical Coding', desc: 'Convert visit notes to CPT codes & HL7 segment.' },
  { icon: '📤', title: '3. Claim Sent', desc: 'Transmit coded claim securely to insurer API.' },
  { icon: '🔍', title: '4. Insurance Check', desc: 'Validate coverage rules & approve payout amount.' },
  { icon: '💳', title: '5. Paid & Closed', desc: 'Settle invoice and archive receipt in PostgreSQL.' },
];

const SERVICES = [
  { label: 'General Doctor Checkup', cpt: 'CPT-99213', amount: 145 },
  { label: 'Metabolic Blood Lab', cpt: 'CPT-80053', amount: 92 },
  { label: 'Diagnostic ECG Test', cpt: 'CPT-93000', amount: 120 },
];

@Component({
  selector: 'app-live-medical',
  template: `
    <div class="med-shell">
      <div class="top-kpis">
        <div class="kpi"><span>ACTIVE VISITS</span><b>{{ visits().length }}</b></div>
        <div class="kpi"><span>PENDING CLAIMS</span><b>\${{ pendingSum() }}</b></div>
        <div class="kpi"><span>SETTLED REVENUE</span><b>\${{ paidSum() }}</b></div>
      </div>

      <div class="lifecycle-card">
        <span class="lbl">5-STAGE MEDICAL BILLING LIFECYCLE (WATCH PROGRESS GLIDE)</span>
        <div class="track-line"><i [style.width.%]="(activeStage() / 4) * 100"></i></div>
        <div class="life-row">
          @for (s of stages; track s.title; let i = $index) {
            <button type="button" class="life-pill" [class.on]="activeStage() === i" [class.passed]="i <= activeStage()" (click)="activeStage.set(i)">
              <span class="life-ico">{{ s.icon }}</span>
              <b>{{ s.title }}</b>
            </button>
          }
        </div>
        <p class="explain">{{ stages[activeStage()].desc }}</p>
      </div>

      <div class="main-grid">
        <div class="col-box">
          <span class="lbl">BOOK &amp; CHECK-IN PATIENT</span>
          <label class="fld">
            <span>Patient Name * (min 2 chars)</span>
            <input type="text" placeholder="Maya Lin" [value]="nameIn()" (input)="nameIn.set(val($event)); formErr.set('')" />
          </label>
          <label class="fld">
            <span>Health Card ID * (format MED-1234)</span>
            <input type="text" placeholder="MED-1042" [value]="cardIn()" (input)="cardIn.set(val($event).toUpperCase()); formErr.set('')" />
          </label>
          <label class="fld">
            <span>Clinical Service</span>
            <select (change)="serviceIdx.set(+val($event))">
              @for (sv of services; track sv.cpt; let i = $index) {
                <option [value]="i">{{ sv.label }} ({{ sv.cpt }} · \${{ sv.amount }})</option>
              }
            </select>
          </label>

          @if (formErr()) {
            <p class="err-box" role="alert">{{ formErr() }}</p>
          }
          <button type="button" class="btn-solid" (click)="bookVisit()">Check-In Patient &rarr;</button>

          <div class="hl7-box">
            <span class="lbl">GENERATED HL7 V2 FEED</span>
            <pre class="code">{{ liveHl7() }}</pre>
          </div>
        </div>

        <div class="col-box">
          <span class="lbl">LIVE PATIENT &amp; CLAIM QUEUE</span>
          @if (queueErr()) {
            <p class="err-box" role="alert">{{ queueErr() }}</p>
          }
          @for (v of visits(); track v.id) {
            <div class="visit-card">
              <div class="row-top">
                <div>
                  <strong>{{ v.patient }}</strong>
                  <span class="muted"> ({{ v.cardId }}) &middot; {{ v.service }} · <b>\${{ v.amount }}</b></span>
                </div>
                <span class="badge" [class.ok]="v.stage === 4">{{ stages[v.stage].title }}</span>
              </div>

              <div class="row-actions">
                <label class="chk">
                  <input type="checkbox" [checked]="v.insuranceVerified" (change)="toggleVerify(v.id)" />
                  <span>Insurance Card Verified</span>
                </label>

                <div class="btns">
                  @if (v.stage < 4) {
                    <button type="button" class="chip" (click)="advanceStage(v.id)">
                      Advance &rarr; {{ stages[v.stage + 1].title }}
                    </button>
                  } @else {
                    <span class="paid-tag">✓ Paid &amp; Closed</span>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .med-shell { display: flex; flex-direction: column; gap: 16px; }
      .top-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 10px; }
      .kpi, .lifecycle-card, .col-box, .visit-card { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); }
      .kpi span, .lbl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; color: var(--accent); }
      .kpi b { font-size: 26px; font-weight: 500; }
      .track-line { height: 5px; background: var(--rule); border-radius: 99px; overflow: hidden; }
      .track-line i { display: block; height: 100%; background: var(--accent); transition: width 0.45s var(--ease); }
      .life-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 100px), 1fr)); gap: 8px; }
      .life-pill { padding: 10px 8px; border: 1px solid var(--rule-strong); border-radius: 8px; background: var(--bg); display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11.5px; color: var(--fg-soft); transition: transform 0.25s var(--ease), border-color 0.25s ease; }
      .life-pill.passed { border-color: color-mix(in srgb, var(--accent) 45%, var(--rule)); color: var(--fg); }
      .life-pill.on { border-color: var(--accent); transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06); }
      .life-pill.on .life-ico { animation: floatBob 1.8s ease-in-out infinite; }
      .explain { padding: 10px 12px; border-left: 3px solid var(--accent); background: var(--bg); border-radius: 4px; font-size: 13.5px; animation: popIn 0.25s var(--ease); }
      .main-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .main-grid { grid-template-columns: 0.9fr 1.3fr; } }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input, .fld select { height: 38px; padding: 0 10px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; }
      .btn-solid { height: 40px; padding: 0 16px; border-radius: 8px; background: var(--fg); color: var(--bg); font-size: 13px; font-weight: 500; transition: transform 0.2s ease, background 0.2s ease; }
      @media (max-width: 480px) { .kpi, .lifecycle-card, .col-box, .visit-card { padding: 12px; } .kpi b { font-size: 20px; } }
      .btn-solid:hover { background: var(--accent); color: #fff; transform: translateY(-1px); }
      .visit-card { background: var(--bg); gap: 10px; animation: popIn 0.3s var(--ease); }
      .row-top, .row-actions { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
      .muted { font-size: 12px; color: var(--fg-soft); }
      .badge, .chip, .paid-tag { font-family: var(--mono); font-size: 10.5px; padding: 5px 10px; border-radius: 99px; border: 1px solid var(--rule-strong); background: var(--bg-alt); }
      .badge.ok, .paid-tag { border-color: var(--accent); color: var(--accent); animation: coinPop 0.35s var(--ease); }
      .chk { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--fg-soft); cursor: pointer; }
      .err-box { padding: 8px 10px; border: 1px solid #b91c1c; border-radius: 6px; font-family: var(--mono); font-size: 11px; color: #b91c1c; background: var(--bg); animation: shakeX 0.3s ease; }
      .code { padding: 10px; font-family: var(--mono); font-size: 10.5px; background: var(--bg); border: 1px solid var(--rule); border-radius: 4px; white-space: pre-wrap; }
    `,
  ],
})
export class AppMedicalComponent {
  protected readonly stages = STAGES;
  protected readonly services = SERVICES;
  protected readonly activeStage = signal(0);
  protected readonly nameIn = signal('Riya Sharma');
  protected readonly cardIn = signal('MED-4092');
  protected readonly serviceIdx = signal(0);
  protected readonly formErr = signal('');
  protected readonly queueErr = signal('');
  protected readonly liveHl7 = signal(HL7_SAMPLES['ADT']);

  protected readonly visits = signal<ClinicVisit[]>([
    {
      id: 'CLM-901',
      cardId: 'MED-1042',
      patient: 'Maya Lin',
      service: 'General Doctor Checkup',
      cpt: 'CPT-99213',
      amount: 145,
      stage: 1,
      insuranceVerified: true,
    },
    {
      id: 'CLM-902',
      cardId: 'MED-2088',
      patient: 'Leo Patel',
      service: 'Metabolic Blood Lab',
      cpt: 'CPT-80053',
      amount: 92,
      stage: 4,
      insuranceVerified: true,
    },
  ]);

  protected readonly pendingSum = computed(() =>
    this.visits()
      .filter((v) => v.stage < 4)
      .reduce((s, v) => s + v.amount, 0),
  );
  protected readonly paidSum = computed(() =>
    this.visits()
      .filter((v) => v.stage === 4)
      .reduce((s, v) => s + v.amount, 0),
  );

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected bookVisit(): void {
    this.formErr.set('');
    const patient = this.nameIn().trim();
    const cardId = this.cardIn().trim();
    if (patient.length < 2) {
      this.formErr.set('Validation: Patient name must be at least 2 characters.');
      return;
    }
    if (!/^MED-\d{4}$/.test(cardId)) {
      this.formErr.set('Validation: Health Card ID must follow format MED-1234.');
      return;
    }
    const sv = SERVICES[this.serviceIdx()] ?? SERVICES[0];
    const id = `CLM-${901 + this.visits().length}`;
    this.visits.update((list) => [
      {
        id,
        cardId,
        patient,
        service: sv.label,
        cpt: sv.cpt,
        amount: sv.amount,
        stage: 0,
        insuranceVerified: false,
      },
      ...list,
    ]);
    this.liveHl7.set(
      `MSH|^~\\&|CLINIC|OPD|BILLING|CORE||ADT^A01|${id}|P|2.5\nPID|1||${cardId}||${patient.toUpperCase()}\nFT1|1||||CG|${sv.cpt}|${sv.label.toUpperCase()}|1||${sv.amount}.00`,
    );
    this.activeStage.set(0);
    this.nameIn.set('');
  }

  protected toggleVerify(id: string): void {
    this.queueErr.set('');
    this.visits.update((list) =>
      list.map((v) => (v.id === id ? { ...v, insuranceVerified: !v.insuranceVerified } : v)),
    );
  }

  protected advanceStage(id: string): void {
    this.queueErr.set('');
    const visit = this.visits().find((v) => v.id === id);
    if (!visit || visit.stage >= 4) return;

    // Business rule validation: cannot send claim or settle without verified insurance card
    if (visit.stage >= 1 && !visit.insuranceVerified) {
      this.queueErr.set(`Blocked for ${visit.patient}: Verify the Insurance Card checkbox before sending claim.`);
      return;
    }

    const next = (visit.stage + 1) as 0 | 1 | 2 | 3 | 4;
    this.visits.update((list) => list.map((v) => (v.id === id ? { ...v, stage: next } : v)));
    this.activeStage.set(next);
  }
}
