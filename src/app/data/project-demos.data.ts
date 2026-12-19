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
  kidSummary: string;
  tryPrompt: string;
  overview: string;
  nodes: ArchNode[];
}

export const PROJECT_DEMO_META: Record<string, ProjectDemoMeta> = {
  '01': {
    index: '01',
    sandboxLabel: '5-Stage Medical Billing Lifecycle',
    kidSummary:
      'Every hospital visit goes through 5 simple steps: check-in, doctor coding, sending the bill to insurance, checking rules, and finishing payment. I built the software that tracks all 5 stages smoothly.',
    tryPrompt: 'Tap any stage (1 to 5) to read what happens, or click Next Lifecycle Step on a patient card!',
    overview:
      'Shows the full 5-stage healthcare revenue cycle (Scheduling -> Coding & HL7 -> Claim Submission -> Adjudication -> Settlement).',
    nodes: [
      {
        id: 'ingest',
        layer: '01 / CLIENT',
        title: 'Web & Mobile Intake',
        summary: 'Clinics book visits and record services cleanly with instant validation.',
        payload: 'POST /api/claims -> Patient: Maya Lin | Checkup | $145',
      },
      {
        id: 'hl7',
        layer: '02 / TRANSLATOR',
        title: 'Automated HL7 Translator',
        summary: 'Turns hospital codes (MSH/PID/FT1) into simple structured records automatically.',
        payload: 'MSH|^~\\&|DEMO_HIS -> { patient: "Maya Lin", service: "Checkup", amount: 145 }',
      },
      {
        id: 'db',
        layer: '03 / DATABASE',
        title: 'Payment Status Tracker',
        summary: 'Tracks every bill safely from Waiting -> Checked -> Paid in PostgreSQL.',
        payload: 'CLAIM #901: SUBMITTED -> VERIFIED -> PAID ✓',
      },
    ],
  },
  '02': {
    index: '02',
    sandboxLabel: 'Offline Restaurant Order & Kitchen Sync',
    kidSummary:
      'Even if a restaurant loses Wi-Fi, cashiers can keep taking food orders and printing kitchen tickets—then everything saves to the cloud once Wi-Fi comes back.',
    tryPrompt: 'Turn Wi-Fi OFF -> Tap food items & Send to Kitchen -> Turn Wi-Fi ON & Sync!',
    overview:
      'Demonstrates offline-first POS resilience using local storage queues and automatic batch reconciliation on reconnect.',
    nodes: [
      {
        id: 'pos-ui',
        layer: '01 / CASHIER',
        title: 'Angular & Electron Register',
        summary: 'Fast touch menu for building orders and calculating bills with zero lag.',
        payload: 'Table T1: 1x Filter Coffee + 1x Masala Dosa = ₹155',
      },
      {
        id: 'queue',
        layer: '02 / OFFLINE BOX',
        title: 'Local Offline Storage',
        summary: 'Saves orders safely on the computer itself whenever internet drops.',
        payload: 'Wi-Fi = OFF -> Saved locally in browser/device queue',
      },
      {
        id: 'sync',
        layer: '03 / CLOUD SYNC',
        title: 'Automatic Sync on Reconnect',
        summary: 'Sends all waiting tickets straight to the main server as soon as Wi-Fi returns.',
        payload: 'Wi-Fi = ON -> Queued KOT tickets synced cleanly ✓',
      },
    ],
  },
  '03': {
    index: '03',
    sandboxLabel: 'Live Package & Ship Map',
    kidSummary:
      'Follow a cargo ship or airplane package across countries step by step so both drivers on phones and managers on laptops see the exact same location.',
    tryPrompt: 'Choose Ship or Plane -> Tap the delivery steps to watch the package travel!',
    overview:
      'Synchronizes mobile field scans with a real-time operations map and REST milestone timeline.',
    nodes: [
      {
        id: 'mobile',
        layer: '01 / PHONE APP',
        title: 'Flutter Driver Scanner',
        summary: 'Warehouse & port workers tap to mark Customs, Departure, and Arrival.',
        payload: 'Driver Scan: "Arrived at Transit Hub" -> Synced in real time',
      },
      {
        id: 'api',
        layer: '02 / SERVER',
        title: 'REST Milestone Engine',
        summary: 'Checks every step order (Packed -> Customs -> On the Way -> Delivered).',
        payload: 'STAGE 2 -> STAGE 3 ("In Transit") updated cleanly',
      },
      {
        id: 'web',
        layer: '03 / WEB MAP',
        title: 'React Operations View',
        summary: 'Updates the live route map and delivery progress bar instantly.',
        payload: 'Route: Chennai -> Rotterdam | Status: On Schedule',
      },
    ],
  },
  '04': {
    index: '04',
    sandboxLabel: 'Match Winner Coins & Admin Dashboard',
    kidSummary:
      'Pick a Soccer, Baseball, or Basketball match, bet virtual coins on the winning team, win coins when your team wins, and see how managers control rules safely.',
    tryPrompt: 'Pick Soccer, Baseball, or Basketball -> Choose a Team -> Bet Coins & Play Match!',
    overview:
      'Combines an interactive multi-sport virtual coin match simulator with Angular role-based administrative management.',
    nodes: [
      {
        id: 'auth',
        layer: '01 / LOGIN BADGE',
        title: 'Verified Identity Token',
        summary: 'Checks who signed in and reads their exact job role.',
        payload: '{ "user": "demo_staff", "role": "MANAGER" }',
      },
      {
        id: 'ui',
        layer: '02 / LOCKS',
        title: 'Smart Permission Locks',
        summary: 'Locks sensitive buttons automatically when a viewer logs in.',
        payload: 'Change Prices = LOCKED for Viewer | OPEN for Owner',
      },
      {
        id: 'api',
        layer: '03 / LOGBOOK',
        title: 'Activity History',
        summary: 'Writes down who tried each button and whether it was allowed.',
        payload: '[ALLOWED] Owner updated daily cap',
      },
    ],
  },
  '05': {
    index: '05',
    sandboxLabel: 'Phone Resume Designer',
    kidSummary:
      'Pick a nice layout, tap your favorite skills like building blocks, and see your resume update live on a phone screen ready to save as a PDF.',
    tryPrompt: 'Type a name -> Tap skill blocks -> Switch styles to see the phone update live!',
    overview:
      'Built in Flutter to separate user content from layout styling and export clean selectable A4 PDFs.',
    nodes: [
      {
        id: 'state',
        layer: '01 / EDITOR',
        title: 'Easy Profile Form',
        summary: 'Stores name, headline, and skills cleanly in one structured profile.',
        payload: 'Profile { name: "Alex", skills: ["Python", "Flutter"] }',
      },
      {
        id: 'layout',
        layer: '02 / THEMES',
        title: 'Instant Style Switcher',
        summary: 'Changes fonts, accent bars, and spacing without re-typing anything.',
        payload: 'Theme switched -> Mobile preview re-rendered instantly',
      },
      {
        id: 'pdf',
        layer: '03 / EXPORT',
        title: 'Clean PDF Maker',
        summary: 'Outputs sharp printable pages ready to send for job applications.',
        payload: 'Exported -> Clean A4 Resume PDF ✓',
      },
    ],
  },
  '06': {
    index: '06',
    sandboxLabel: 'Secret PIN Lockbox',
    kidSummary:
      'A private digital treasure box: only your 4-digit PIN unlocks it, and it scrambles secret words into unreadable code so nobody else can peek.',
    tryPrompt: 'Tap 1 - 2 - 3 - 4 on the phone keypad -> Then type any secret word to scramble it!',
    overview:
      'Demonstrates PIN-gated mobile access and real client-side AES-256-GCM cryptography via Web Crypto.',
    nodes: [
      {
        id: 'kdf',
        layer: '01 / PIN LOCK',
        title: 'Device Lock Gate',
        summary: 'Hides everything until the correct 4-digit PIN is entered.',
        payload: 'PIN 1234 -> Vault Unlocked ✓',
      },
      {
        id: 'crypto',
        layer: '02 / SCRAMBLER',
        title: 'AES-256 Encryption',
        summary: 'Turns readable words into randomized encrypted hex code.',
        payload: '"my-secret" -> "aes256:8f41c09b..."',
      },
      {
        id: 'vault',
        layer: '03 / STORAGE',
        title: 'Safe Local Storage',
        summary: 'Never saves readable passwords—only locked encrypted records.',
        payload: 'Stored locally with zero plaintext',
      },
    ],
  },
  '07': {
    index: '07',
    sandboxLabel: 'Hands-Free Auto Reader',
    kidSummary:
      'Instead of swiping with your thumb while reading or presenting, press Play and the phone scrolls smoothly all by itself—like a teleprompter!',
    tryPrompt: 'Press Play -> Slide Turtle to Rabbit to change scroll speed!',
    overview:
      'Flutter Android accessibility utility using smooth sub-pixel loop steps and floating overlay controls.',
    nodes: [
      {
        id: 'loop',
        layer: '01 / MOTION',
        title: 'Smooth Scroll Engine',
        summary: 'Moves the page gently frame by frame without jerky jumps.',
        payload: 'tick() -> move smoothly by speed multiplier',
      },
      {
        id: 'overlay',
        layer: '02 / CONTROLS',
        title: 'Floating Speed Pill',
        summary: 'Lets you pause, speed up, slow down, or reverse direction anytime.',
        payload: 'Speed: 2.0x | Playing: true',
      },
      {
        id: 'ux',
        layer: '03 / COMFORT',
        title: 'Auto-Loop Reading',
        summary: 'Tracks reading percentage and wraps cleanly when finished.',
        payload: 'Reached 100% -> Ready to replay cleanly',
      },
    ],
  },
  '08': {
    index: '08',
    sandboxLabel: 'Finezo Wallet & Analytics Dashboard',
    kidSummary:
      'Track every rupee or dollar you spend from your Hand Cash wallet or Bank Account without needing internet—and watch the dashboard show where your money goes!',
    tryPrompt: 'Pick Hand Cash or Bank Account -> Choose an amount & category -> Tap Save to SQLite!',
    overview:
      'Built completely offline-first in Flutter with a local SQLite database for zero-latency wallet tracking, dual Hand Cash / Account balances, and summary charts.',
    nodes: [
      {
        id: 'wallets',
        layer: '01 / FLUTTER UI',
        title: 'Hand Cash & Bank Wallets',
        summary: 'Keeps physical cash-in-hand and bank account balances separate yet summed together cleanly.',
        payload: 'WALLETS: { handCash: 1450, bankAccount: 6800, total: 8250 }',
      },
      {
        id: 'sqlite',
        layer: '02 / SQLITE DB',
        title: '100% Offline Local Storage',
        summary: 'Stores expenses, income, and categories directly on the phone in indexed SQLite tables.',
        payload: 'INSERT INTO transactions (wallet, type, category, amount)\nVALUES ("HAND_CASH", "EXPENSE", "Food", 120);',
      },
      {
        id: 'dash',
        layer: '03 / DASHBOARD',
        title: 'Instant Spending Summary',
        summary: 'Aggregates category totals and cash-vs-bank ratios directly via SQLite queries.',
        payload: 'SELECT category, SUM(amount) FROM transactions GROUP BY category;',
      },
    ],
  },
};

export const HL7_SAMPLES: Record<string, string> = {
  ADT: 'MSH|^~\\&|DEMO_HIS|CLINIC_01|BILLING|CORE||ADT^A01|MSG001|P|2.5\nPID|1||PAT-1042||LIN^MAYA||19940514|F\nFT1|1||||CG|CPT-99213|CHECKUP|1||145.00',
  DFT: 'MSH|^~\\&|DEMO_LAB|CLINIC_02|BILLING|CORE||DFT^P03|MSG002|P|2.5\nPID|1||PAT-2088||PATEL^LEO||19901102|M\nFT1|1||||CG|CPT-80053|BLOOD_TEST|1||92.00',
};
