export type ThemeMode = 'paper' | 'sage' | 'charcoal';

export type ProjectCategory = 'all' | 'enterprise' | 'mobile' | 'desktop';

export interface KpiMetric {
  target: number;
  pad: number;
  suffix?: string;
  title: string;
  note: string;
}

export interface ExperienceItem {
  dates: string;
  location: string;
  role: string;
  company: string;
  highlights: { lead: string; detail: string }[];
}

export interface ProjectItem {
  index: string;
  title: string;
  scope: string;
  description: string;
  stack: string;
  categories: Exclude<ProjectCategory, 'all'>[];
}

export interface SkillGroup {
  title: string;
  count: string;
  items: string[];
}

export interface EducationItem {
  degree: string;
  institution: string;
  period: string;
}

// Stored under a non-indexed vault path and streamed programmatically after email verification
export const RESUME_PDF_PATH = 'vault/ms-cv-8f42a9d1.pdf';
export const RESUME_DOWNLOAD_NAME = 'Maheshkumar_Full_Stack_Resume.pdf';

// Optional: paste your free Web3Forms access key (https://web3forms.com) or Google Apps Script / Worker URL
// to receive visitor resume downloads & contact inquiries directly in your private inbox.
export const WEB3FORMS_ACCESS_KEY: string = '';
export const LEAD_WEBHOOK_URL: string = 'https://script.google.com/macros/s/AKfycbyNId1XBZPtuQTfjrlClBIDrGVE3VZ2hDcHU6rGAqgv26v-cvZXtvSTXjKYDZLdFPsNfg/exec';
export const SCROLL_VIDEO_URL =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/45567745-d826-44a2-a5ce-7ef670944e60.mp4';

export const KPI_METRICS: KpiMetric[] = [
  {
    target: 3,
    pad: 2,
    suffix: '+',
    title: 'Years Experience',
    note: '01/2024 – PRESENT (3 YRS)',
  },
  {
    target: 8,
    pad: 2,
    title: 'Shipped Projects',
    note: '4 ENTERPRISE · 4 UTILITIES',
  },
  {
    target: 4,
    pad: 2,
    title: 'Target Platforms',
    note: 'WEB · MOBILE · DESKTOP · API',
  },
  {
    target: 26,
    pad: 2,
    title: 'Core Technologies',
    note: 'ANGULAR · REACT · FLUTTER · DJANGO',
  },
];

export const EXPERIENCE_LIST: ExperienceItem[] = [
  {
    dates: '06/2026 – Present',
    location: 'Chennai · Role 02',
    role: 'Software Engineer',
    company: 'MyFluiditi Software Solutions',
    highlights: [
      {
        lead: '4 core healthcare modules:',
        detail: 'Medical Billing, Claims Management, Payment Processing, and Provider Management.',
      },
      {
        lead: 'REST APIs using Django REST Framework:',
        detail: 'Built and integrated secure backend services for healthcare data exchange.',
      },
    ],
  },
  {
    dates: '01/2024 – 05/2026',
    location: 'Chennai · Role 01',
    role: 'Software Engineer',
    company: 'Yangoos Technologies',
    highlights: [
      {
        lead: 'POS & KOT applications:',
        detail: 'Developed using Angular, Ionic, and Electron.js with offline storage, synchronization, and REST APIs.',
      },
      {
        lead: 'Betting Management dashboards:',
        detail: 'Built in Angular with authentication, authorization, and REST integration.',
      },
      {
        lead: 'Import & Export Shipment Tracking:',
        detail: 'Web and mobile applications using React.js and Flutter with real-time REST APIs.',
      },
      {
        lead: 'Medical Billing & Healthcare Automation:',
        detail: 'Built across React.js, Flutter, Python, Django, and PostgreSQL with HL7 message processing.',
      },
      {
        lead: 'Flutter Job Portal:',
        detail: 'Developed job search, filters, profile management, and application workflows.',
      },
    ],
  },
];

export const PROJECT_FILTERS: { key: ProjectCategory; label: string }[] = [
  { key: 'all', label: 'All (08)' },
  { key: 'enterprise', label: 'Enterprise Web (04)' },
  { key: 'mobile', label: 'Flutter Mobile (06)' },
  { key: 'desktop', label: 'Desktop (01)' },
];

export const PROJECTS_LIST: ProjectItem[] = [
  {
    index: '01',
    title: 'Medical Billing & Healthcare Automation',
    scope: '5 modules · HL7 interoperability',
    description:
      'Patient management, appointment scheduling, billing, claims, payments, and HL7 message processing.',
    stack: 'React.js · Flutter · Django · PostgreSQL',
    categories: ['enterprise', 'mobile'],
  },
  {
    index: '02',
    title: 'Offline POS & KOT System',
    scope: 'Offline storage · Desktop sync',
    description:
      'Point-of-sale billing, Kitchen Order Ticket flows, local file storage, and offline sales sync.',
    stack: 'Angular · Ionic · Electron.js',
    categories: ['enterprise', 'desktop'],
  },
  {
    index: '03',
    title: 'Import & Export Shipment Tracking',
    scope: '2 clients · Real-time logistics',
    description:
      'Web and mobile shipment tracking for import/export logistics backed by real-time REST APIs.',
    stack: 'React.js · Flutter · REST APIs',
    categories: ['enterprise', 'mobile'],
  },
  {
    index: '04',
    title: 'Betting Management Platform',
    scope: 'Auth · Role-based dashboards',
    description:
      'Angular administrative dashboards with authentication, role authorization, and REST API integration.',
    stack: 'Angular · TypeScript · REST APIs',
    categories: ['enterprise'],
  },
  {
    index: '05',
    title: 'Resume Builder App',
    scope: 'Flutter · PDF export',
    description:
      'Mobile application to create, edit, preview, and export professional resumes with customizable templates.',
    stack: 'Flutter · Dart',
    categories: ['mobile'],
  },
  {
    index: '06',
    title: 'Vault Manager',
    scope: 'Flutter · Encrypted storage',
    description:
      'Secure password and document manager with encrypted local device storage.',
    stack: 'Flutter · Local Encryption',
    categories: ['mobile'],
  },
  {
    index: '07',
    title: 'Auto Scroll App',
    scope: 'Flutter · Hands-free utility',
    description:
      'Automatic screen content scroller with adjustable speed for reading and presentations.',
    stack: 'Flutter · Android',
    categories: ['mobile'],
  },
  {
    index: '08',
    title: 'Finezo — Offline Expense Tracker',
    scope: 'Flutter · SQLite · Cash & Account',
    description:
      'Offline expense and income tracker managing Hand Cash and Bank Account balances with a visual spending dashboard.',
    stack: 'Flutter · Dart · SQLite',
    categories: ['mobile'],
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    title: 'Frontend',
    count: '08',
    items: [
      'Angular',
      'React.js',
      'TypeScript & JavaScript',
      'HTML5 & CSS3',
      'Tailwind CSS',
      'Bootstrap 5',
    ],
  },
  {
    title: 'Mobile & Desktop',
    count: '03',
    items: ['Flutter', 'Ionic', 'Electron.js'],
  },
  {
    title: 'Backend & Data',
    count: '07',
    items: [
      'Python',
      'Django',
      'Django REST Framework',
      'REST APIs',
      'PostgreSQL',
      'SQLite',
      'HL7 Integration',
    ],
  },
  {
    title: 'DevOps & Tools',
    count: '08',
    items: [
      'Git & GitHub',
      'Linux & Nginx',
      'Gunicorn & Docker',
      'Postman & VS Code',
      'Android Studio & Play Store',
    ],
  },
];

export const EDUCATION_LIST: EducationItem[] = [
  {
    degree: 'B.E — Electronics & Communication',
    institution: 'University College Of Engineering Kanchipuram',
    period: '2019 – 2023',
  },
  {
    degree: 'Higher Secondary (HSC)',
    institution: 'Dhivya Matric Hr. Sec School, Chetpet',
    period: '2018 – 2019',
  },
  {
    degree: 'Secondary School (SSLC)',
    institution: 'Annai Renugammbal Matric Hr. Sec School, Kolavoor',
    period: '2016 – 2017',
  },
];
