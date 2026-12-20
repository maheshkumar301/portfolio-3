import { Component, computed, signal } from '@angular/core';
import { HL7_SAMPLES } from '../../../data/project-demos.data';

interface ClinicVisit {
  id: string;
  cardId: string;
  patient: string;
  insurer: string;
  service: string;
  cpt: string;
  amount: number;
  stage: 0 | 1 | 2 | 3 | 4;
  insuranceVerified: boolean;
}

const STAGES = [
  { title: '1. Check-In', desc: 'Confirm patient name and health card number at the front desk.' },
  { title: '2. Doctor Codes', desc: 'Turn visit notes into standard billing codes and an HL7 record.' },
  { title: '3. Sent to Insurer', desc: 'Deliver the electronic bill securely to the insurance company.' },
  { title: '4. Insurance Check', desc: 'Confirm coverage rules and approve the payout amount.' },
  { title: '5. Paid & Closed', desc: 'Mark the visit paid and store the receipt in PostgreSQL.' },
];

const SERVICES = [
  { label: 'General Doctor Checkup', cpt: 'CPT-99213', insurer: 'Metro Health', amount: 145 },
  { label: 'Metabolic Blood Lab', cpt: 'CPT-80053', insurer: 'CareFirst Plan', amount: 92 },
  { label: 'Heart Rhythm Test', cpt: 'CPT-93000', insurer: 'National Plan', amount: 120 },
];

@Component({
  selector: 'app-live-medical',
  template: `
    <div class="med-shell">
      <div class="top-bar">
        <div class="kpi-strip">
          <div class="kpi"><span>PATIENTS TODAY</span><b class="num">{{ visits().length }}</b></div>
          <div class="kpi"><span>NEEDS CARD CHECK</span><b class="num">{{ exceptionCount() }}</b></div>
          <div class="kpi"><span>PENDING BILLS</span><b class="num">\${{ pendingSum() }}</b></div>
          <div class="kpi"><span>PAID BILLS</span><b class="num">\${{ paidSum() }}</b></div>
        </div>

        <button type="button" class="privacy-btn" [class.on]="phiMasked()" (click)="phiMasked.set(!phiMasked())">
          {{ phiMasked() ? 'Names Hidden (Private)' : 'Hide Patient Names' }}
        </button>
      </div>

      <div class="lifecycle-card">
        <div class="row-top">
          <span class="lbl">5-STAGE HOSPITAL BILLING STEPS</span>
          <span class="badge st-ok">HL7 Sync Ready</span>
        </div>
        <div class="track-line"><i [style.width.%]="(activeStage() / 4) * 100"></i></div>
        <div class="life-row">
          @for (s of stages; track s.title; let i = $index) {
            <button type="button" class="life-pill" [class.on]="activeStage() === i" [class.passed]="i <= activeStage()" (click)="activeStage.set(i)">
              <b>{{ s.title }}</b>
            </button>
          }
        </div>
        <p class="explain">{{ stages[activeStage()].desc }}</p>
      </div>

      <div class="main-grid">
        <div class="col-box">
          <span class="lbl">CHECK IN A NEW PATIENT</span>
          <label class="fld">
            <span>Patient Name *</span>
            <input type="text" placeholder="Maya Lin" [value]="nameIn()" (input)="nameIn.set(val($event)); formErr.set('')" />
          </label>
          <label class="fld">
            <span>Health Card Number * (MED-1234)</span>
            <input type="text" placeholder="MED-1042" [value]="cardIn()" (input)="cardIn.set(val($event).toUpperCase()); formErr.set('')" />
          </label>
          <label class="fld">
            <span>Visit Service</span>
            <select (change)="serviceIdx.set(+val($event))">
              @for (sv of services; track sv.cpt; let i = $index) {
                <option [value]="i">{{ sv.label }} (\${{ sv.amount }})</option>
              }
            </select>
          </label>

          @if (formErr()) {
            <p class="err-box" role="alert">{{ formErr() }}</p>
          }
          <button type="button" class="btn-solid" (click)="bookVisit()">Check In Patient &rarr;</button>

          <div class="hl7-box">
            <div class="row-top">
              <span class="lbl">HOSPITAL HL7 RECORD</span>
              <button type="button" class="chip" (click)="showHl7.set(!showHl7())">{{ showHl7() ? 'Hide' : 'View' }}</button>
            </div>
            @if (showHl7()) {
              <pre class="code">{{ liveHl7() }}</pre>
            }
          </div>
        </div>

        <div class="col-box">
          <div class="row-top">
            <span class="lbl">ACTIVE VISIT QUEUE ({{ visibleVisits().length }})</span>
            <div class="btns">
              <button type="button" class="chip" [class.on]="queueFilter() === 'ALL'" (click)="queueFilter.set('ALL')">All ({{ visits().length }})</button>
              <button type="button" class="chip" [class.on]="queueFilter() === 'EXC'" (click)="queueFilter.set('EXC')">Needs Check ({{ exceptionCount() }})</button>
            </div>
          </div>

          @if (queueErr()) {
            <p class="err-box" role="alert">{{ queueErr() }}</p>
          }

          @for (v of visibleVisits(); track v.id) {
            <div class="visit-card" [class.flagged]="!v.insuranceVerified && v.stage < 4">
              <div class="row-top">
                <div>
                  <strong>{{ maskName(v.patient) }}</strong>
                  <span class="muted"> · {{ maskCard(v.cardId) }}</span>
                </div>
                <span class="badge" [class.st-ok]="v.stage === 4" [class.st-warn]="v.stage < 4 && !v.insuranceVerified">
                  {{ stages[v.stage].title }}
                </span>
              </div>

              <div class="meta-pills">
                <span class="code-tag">{{ v.insurer }}</span>
                <span class="code-tag">{{ v.service }}</span>
                <span class="code-tag">{{ v.cpt }}</span>
                <span class="code-tag num">\${{ v.amount }}</span>
              </div>

              @if (!v.insuranceVerified && v.stage < 4) {
                <div class="fix-bar">
                  <span>Health card still needs verification before sending bill</span>
                  <button type="button" class="fix-btn" (click)="autoFixVerify(v.id)">Verify Now</button>
                </div>
              }

              <div class="row-actions">
                <label class="chk">
                  <input type="checkbox" [checked]="v.insuranceVerified" (change)="toggleVerify(v.id)" />
                  <span>Insurance Card Verified</span>
                </label>

                @if (v.stage < 4) {
                  <button type="button" class="chip on-btn" (click)="advanceStage(v.id)">
                    Next Step &rarr; {{ stages[v.stage + 1].title }}
                  </button>
                } @else {
                  <span class="badge st-ok">Paid &amp; Closed</span>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .med-shell, .col-box, .hl7-box { display: flex; flex-direction: column; gap: 14px; }
      .top-bar, .row-top, .row-actions, .btns, .meta-pills { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .meta-pills { justify-content: flex-start; }
      .kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 125px), 1fr)); gap: 10px; flex: 1; }
      .kpi, .lifecycle-card, .col-box, .visit-card { padding: 14px 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 6px; display: flex; flex-direction: column; gap: 10px; }
      .kpi span, .lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.06em; color: var(--fg-faint); }
      .kpi b { font-size: 23px; font-weight: 500; }
      .privacy-btn { height: 36px; padding: 0 13px; border: 1px solid var(--rule-strong); border-radius: 4px; font-family: var(--mono); font-size: 11px; background: var(--bg-alt); color: var(--fg); }
      .privacy-btn.on { border-color: var(--accent); color: var(--accent); }
      .track-line { height: 4px; background: var(--rule); border-radius: 99px; overflow: hidden; }
      .track-line i { display: block; height: 100%; background: var(--accent); transition: width 0.4s var(--ease); }
      .life-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 105px), 1fr)); gap: 8px; }
      .life-pill { padding: 10px 8px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); font-size: 12px; color: var(--fg-soft); text-align: center; }
      .life-pill.passed { border-color: color-mix(in srgb, var(--accent) 45%, var(--rule)); color: var(--fg); }
      .life-pill.on { border-color: var(--accent); font-weight: 500; }
      .explain { padding: 9px 12px; border-left: 3px solid var(--accent); background: var(--bg); font-size: 13.5px; color: var(--fg-soft); }
      .main-grid { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
      @media (min-width: 860px) { .main-grid { grid-template-columns: 0.9fr 1.35fr; } }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input, .fld select { height: 36px; padding: 0 10px; border: 1px solid var(--rule-strong); border-radius: 4px; background: var(--bg); color: var(--fg); font: inherit; }
      .btn-solid { height: 40px; padding: 0 16px; border-radius: 4px; background: var(--fg); color: var(--bg); font-size: 13px; font-weight: 500; }
      .visit-card { background: var(--bg); animation: popIn 0.25s var(--ease); }
      .visit-card.flagged { border-left: 3px solid #b45309; }
      .muted { font-size: 12px; color: var(--fg-soft); }
      .badge, .chip, .code-tag { font-family: var(--mono); font-size: 10px; padding: 4px 9px; border-radius: 4px; border: 1px solid var(--rule-strong); background: var(--bg-alt); color: var(--fg); }
      .code-tag { color: var(--fg-soft); }
      .chip.on, .on-btn { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .fix-bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border-radius: 4px; background: rgba(180,83,9,0.08); border: 1px solid rgba(180,83,9,0.3); font-size: 12px; color: var(--fg); }
      .fix-btn { padding: 4px 10px; border-radius: 4px; background: var(--accent); color: #fff; font-family: var(--mono); font-size: 10.5px; }
      .chk { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--fg-soft); cursor: pointer; }
      .code { padding: 10px; font-family: var(--mono); font-size: 10.5px; background: var(--bg); border: 1px solid var(--rule); border-radius: 4px; white-space: pre-wrap; }
      @media (max-width: 480px) { .kpi, .lifecycle-card, .col-box, .visit-card { padding: 12px; } .kpi b { font-size: 19px; } }
    `,
  ],
})
export class AppMedicalComponent {
  protected readonly stages = STAGES;
  protected readonly services = SERVICES;
  protected readonly activeStage = signal(0);
  protected readonly phiMasked = signal(false);
  protected readonly showHl7 = signal(true);
  protected readonly queueFilter = signal<'ALL' | 'EXC'>('ALL');

  protected readonly nameIn = signal('Riya Sharma');
  protected readonly cardIn = signal('MED-4092');
  protected readonly serviceIdx = signal(0);
  protected readonly formErr = signal('');
  protected readonly queueErr = signal('');
  protected readonly liveHl7 = signal(HL7_SAMPLES['ADT']);

  protected readonly visits = signal<ClinicVisit[]>([
    {
      id: 'CLM-901', cardId: 'MED-1042', patient: 'Maya Lin', insurer: 'Metro Health',
      service: 'General Doctor Checkup', cpt: 'CPT-99213', amount: 145, stage: 1, insuranceVerified: false,
    },
    {
      id: 'CLM-902', cardId: 'MED-2088', patient: 'Leo Patel', insurer: 'CareFirst Plan',
      service: 'Metabolic Blood Lab', cpt: 'CPT-80053', amount: 92, stage: 4, insuranceVerified: true,
    },
  ]);

  protected readonly exceptionCount = computed(
    () => this.visits().filter((v) => v.stage < 4 && !v.insuranceVerified).length,
  );
  protected readonly visibleVisits = computed(() =>
    this.queueFilter() === 'EXC'
      ? this.visits().filter((v) => v.stage < 4 && !v.insuranceVerified)
      : this.visits(),
  );
  protected readonly pendingSum = computed(() =>
    this.visits().filter((v) => v.stage < 4).reduce((s, v) => s + v.amount, 0),
  );
  protected readonly paidSum = computed(() =>
    this.visits().filter((v) => v.stage === 4).reduce((s, v) => s + v.amount, 0),
  );

  protected val(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected maskName(name: string): string {
    if (!this.phiMasked()) return name;
    return name.split(' ').map((p) => (p[0] ?? '') + '***').join(' ');
  }

  protected maskCard(card: string): string {
    return this.phiMasked() ? 'MED-****' : card;
  }

  protected bookVisit(): void {
    this.formErr.set('');
    const patient = this.nameIn().trim();
    const cardId = this.cardIn().trim();
    if (patient.length < 2) {
      this.formErr.set('Enter a patient name (at least 2 letters).');
      return;
    }
    if (!/^MED-\d{4}$/.test(cardId)) {
      this.formErr.set('Card number must match format MED-1234.');
      return;
    }
    const sv = SERVICES[this.serviceIdx()] ?? SERVICES[0];
    const id = `CLM-${901 + this.visits().length}`;
    this.visits.update((list) => [
      { id, cardId, patient, insurer: sv.insurer, service: sv.label, cpt: sv.cpt, amount: sv.amount, stage: 0, insuranceVerified: false },
      ...list,
    ]);
    this.liveHl7.set(`MSH|^~\\&|CLINIC|OPD|BILLING|CORE||ADT^A01|${id}|P|2.5\nPID|1||${cardId}||${patient.toUpperCase()}\nFT1|1||||CG|${sv.cpt}|${sv.label.toUpperCase()}|1||${sv.amount}.00`);
    this.activeStage.set(0);
    this.nameIn.set('');
  }

  protected autoFixVerify(id: string): void {
    this.queueErr.set('');
    this.visits.update((list) => list.map((v) => (v.id === id ? { ...v, insuranceVerified: true } : v)));
  }

  protected toggleVerify(id: string): void {
    this.queueErr.set('');
    this.visits.update((list) => list.map((v) => (v.id === id ? { ...v, insuranceVerified: !v.insuranceVerified } : v)));
  }

  protected advanceStage(id: string): void {
    this.queueErr.set('');
    const visit = this.visits().find((v) => v.id === id);
    if (!visit || visit.stage >= 4) return;
    if (visit.stage >= 1 && !visit.insuranceVerified) {
      this.queueErr.set(`Verify ${visit.patient}'s insurance card before sending to the insurer.`);
      return;
    }
    const next = (visit.stage + 1) as 0 | 1 | 2 | 3 | 4;
    this.visits.update((list) => list.map((v) => (v.id === id ? { ...v, stage: next } : v)));
    this.activeStage.set(next);
  }
}
