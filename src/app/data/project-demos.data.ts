export interface ArchNode {
  id: string;
  layer: string;
  title: string;
  summary: string;
  payload: string;
}

export interface ProjectDemoMeta {
  index: string;
  sandboxLabel: string;
  overview: string;
  nodes: ArchNode[];
}

export const PROJECT_DEMO_META: Record<string, ProjectDemoMeta> = {
  '01': {
    index: '01',
    sandboxLabel: 'HL7 Parser & Claim Lifecycle',
    overview:
      'Demonstrates HL7 v2 segment tokenization into normalized JSON and a stateful claim verification workflow using synthetic placeholder identifiers.',
    nodes: [
      {
        id: 'ingest',
        layer: '01 / CLIENT',
        title: 'React Web & Flutter Intake',
        summary: 'Captures appointment, charge codes, and payer eligibility checks with field-level validation.',
        payload: 'POST /api/v1/claims\n{ "patientRef": "PAT-1042", "code": "CPT-99213", "amount": 145.00 }',
      },
      {
        id: 'hl7',
        layer: '02 / PARSER',
        title: 'Django HL7 Segment Parser',
        summary: 'Splits MSH, PID, PV1, and FT1 segments, validates delimiters, and maps clinical codes.',
        payload: 'MSH|^~\\&|DEMO_HIS|FACILITY_A|BILLING|CORE\nPID|1||PAT-1042||DOE^JANE||19900412|F',
      },
      {
        id: 'db',
        layer: '03 / STORAGE',
        title: 'PostgreSQL Relational Ledger',
        summary: 'Transactional claim status transitions with audit timestamps and idempotent reconciliation.',
        payload: 'STATUS: SUBMITTED -> VERIFIED -> PAID\nAUDIT: claim_id=CLM-904, reconciled=true',
      },
    ],
  },
  '02': {
    index: '02',
    sandboxLabel: 'Offline POS & KOT Sync Queue',
    overview:
      'Simulates billing without connectivity: orders are written to local storage with KOT numbers and synced automatically once back online.',
    nodes: [
      {
        id: 'pos-ui',
        layer: '01 / SHELL',
        title: 'Angular & Electron Desktop',
        summary: 'Keyboard-friendly POS catalog, modifiers, tax calculation, and instant local KOT generation.',
        payload: 'KOT #108 | Table 04\n2x Filter Coffee | 1x Masala Dosa | Status: QUEUED_OFFLINE',
      },
      {
        id: 'queue',
        layer: '02 / LOCAL',
        title: 'IndexedDB / File Queue',
        summary: 'Persists un-synced orders and sequence counters locally when internet drops mid-service.',
        payload: 'localQueue.length = 2\npendingSyncBytes = 640B',
      },
      {
        id: 'sync',
        layer: '03 / SYNC',
        title: 'Batch REST Reconciliation',
        summary: 'Flushes queued transactions sequentially with conflict-safe client timestamps on reconnect.',
        payload: 'POST /api/pos/sync-batch -> 200 OK (2 orders committed)',
      },
    ],
  },
  '03': {
    index: '03',
    sandboxLabel: 'Shipment Milestone Stepper',
    overview:
      'Models real-time multi-stage freight tracking synced across desktop web dashboards and mobile field updates.',
    nodes: [
      {
        id: 'mobile',
        layer: '01 / FIELD',
        title: 'Flutter Checkpoint Scan',
        summary: 'Field agents log customs, port arrival, and dispatch handoffs from mobile devices.',
        payload: 'PATCH /shipments/DEMO-101/stage\n{ "stage": "CUSTOMS_CLEARED", "hub": "Port Terminal B" }',
      },
      {
        id: 'api',
        layer: '02 / API',
        title: 'REST Event Timeline',
        summary: 'Maintains ordered state transitions and validates allowed next milestones per shipment type.',
        payload: 'BOOKED -> CUSTOMS_CLEARED -> IN_TRANSIT -> DELIVERED',
      },
      {
        id: 'web',
        layer: '03 / DASHBOARD',
        title: 'React Live Operations View',
        summary: 'Renders ETA deltas, container status tags, and structured manifest inspection.',
        payload: 'Container DEMO-101 | Mode: Sea Freight | ETA: On Schedule',
      },
    ],
  },
  '04': {
    index: '04',
    sandboxLabel: 'Role-Based Access & Ledger',
    overview:
      'Demonstrates generic enterprise role-based access control (RBAC) where guards, actions, and metrics adapt cleanly per role.',
    nodes: [
      {
        id: 'auth',
        layer: '01 / AUTH',
        title: 'Token & Role Claims',
        summary: 'JWT payload carries scoped permissions enforced by both Angular route guards and backend checks.',
        payload: '{ "sub": "demo_user", "role": "MANAGER", "scopes": ["view_metrics", "approve_limit"] }',
      },
      {
        id: 'ui',
        layer: '02 / GUARDS',
        title: 'Reactive Permission Matrix',
        summary: 'UI controls dynamically enable or restrict sensitive administrative actions by role tier.',
        payload: 'canEditMarket = role === "SUPER_ADMIN"\ncanExportReport = role !== "GUEST"',
      },
      {
        id: 'api',
        layer: '03 / SERVICE',
        title: 'Validated REST Audit Trail',
        summary: 'Every administrative change records actor role, action type, and UTC timestamp.',
        payload: 'AUDIT_LOG: actor=OPS_MANAGER action=THRESHOLD_UPDATE ts=2026-12-19T12:00Z',
      },
    ],
  },
  '05': {
    index: '05',
    sandboxLabel: 'Template Customizer & Export Preview',
    overview:
      'Interactive mobile-frame resume composer demonstrating structured sections, instant template switching, and clean print layout.',
    nodes: [
      {
        id: 'state',
        layer: '01 / DART',
        title: 'Structured Profile Model',
        summary: 'Separates content sections (headline, skills, experience) from visual theme layouts.',
        payload: 'ResumeDoc { template: "EDITORIAL", role: "Full-Stack Engineer", skills: 6 }',
      },
      {
        id: 'layout',
        layer: '02 / RENDER',
        title: 'Multi-Template Layout Engine',
        summary: 'Switches typography hierarchy and column density instantly without re-entering content.',
        payload: 'ACTIVE_THEME: "Classic" | "Compact" -> reflowed in <16ms',
      },
      {
        id: 'pdf',
        layer: '03 / EXPORT',
        title: 'Vector PDF Generation',
        summary: 'Produces crisp selectable-text A4 PDF output ready for recruiter sharing.',
        payload: 'exportPdf(doc) -> A4 Vector Output (Selectable Text)',
      },
    ],
  },
  '06': {
    index: '06',
    sandboxLabel: 'AES-GCM Local Vault Visualizer',
    overview:
      'Demonstrates PIN-gated access and genuine client-side Web Crypto AES-GCM encryption so secrets are never stored in plaintext.',
    nodes: [
      {
        id: 'kdf',
        layer: '01 / KEY',
        title: 'Passphrase / PIN Lock Gate',
        summary: 'Requires user secret verification before unlocking decrypted credential records in memory.',
        payload: 'DEMO_PIN = "1234" -> Key derived locally on device',
      },
      {
        id: 'crypto',
        layer: '02 / CIPHER',
        title: 'AES-256-GCM Cipher Engine',
        summary: 'Generates fresh random IV bytes per entry and outputs authenticated ciphertext.',
        payload: 'subtle.encrypt({ name: "AES-GCM", iv: Uint8Array(12) }, key, data)',
      },
      {
        id: 'vault',
        layer: '03 / STORAGE',
        title: 'Zero-Plaintext Local Store',
        summary: 'Only encrypted blobs and non-sensitive labels touch local persistent storage.',
        payload: '{ "label": "Demo SSH Key", "iv": "k9P2...", "cipherText": "a8F1c..." }',
      },
    ],
  },
  '07': {
    index: '07',
    sandboxLabel: 'Adjustable Speed Auto-Scroller',
    overview:
      'Simulates the hands-free mobile presentation & reading utility with real-time velocity tuning and loop controls.',
    nodes: [
      {
        id: 'loop',
        layer: '01 / TIMER',
        title: 'Frame-Synced Scroll Loop',
        summary: 'Accumulates sub-pixel velocity deltas per frame for smooth jitter-free scrolling.',
        payload: 'scrollOffset += speedMultiplier * deltaSeconds * basePxPerSec',
      },
      {
        id: 'overlay',
        layer: '02 / UTILITY',
        title: 'Floating Speed Controller',
        summary: 'Instant Play/Pause, 0.5x–5x speed curve, and direction reversal controls.',
        payload: 'STATE: { playing: true, speed: "2.5x", autoLoop: true }',
      },
      {
        id: 'ux',
        layer: '03 / UX',
        title: 'Touch Override Handling',
        summary: 'Resets cleanly when the user manually drags or taps top-return.',
        payload: 'onManualScroll -> pauseAutoTimer() cleanly',
      },
    ],
  },
};

export const HL7_SAMPLES: Record<string, string> = {
  ADT: 'MSH|^~\\&|DEMO_HIS|CLINIC_01|BILLING|CORE|202612191015||ADT^A01|MSG001|P|2.5\nPID|1||PAT-1042||DOE^JANE||19910514|F\nPV1|1|O|OPD^101^01||||DR_SMITH\nFT1|1||20261219||CG|CPT-99213|CONSULTATION|1||145.00',
  DFT: 'MSH|^~\\&|DEMO_LAB|CLINIC_02|BILLING|CORE|202612191130||DFT^P03|MSG002|P|2.5\nPID|1||PAT-2088||KHAN^AARON||19861102|M\nPV1|1|O|LAB^04||||DR_PATEL\nFT1|1||20261219||CG|CPT-80053|METABOLIC_PANEL|1||92.50',
};
