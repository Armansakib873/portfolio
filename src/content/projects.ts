import type { Media, Project } from './schema';

// Projects from github.com/Armansakib873, live ones first. MealCalPro and
// labGenie copy is written from the apps' own screens; entries still marked
// DEMO need real details from the owner.

const placeholder = (title: string): Media => ({
  src: '/media/placeholder.svg',
  alt: `Placeholder cover for ${title}`,
  width: 1600,
  height: 900,
});

export const projects: Project[] = [
  {
    slug: 'mealcalpro',
    code: 'PROJ_01',
    title: 'MealCalPro',
    tagline: 'Mess meal management, in Bangla',
    year: 2026,
    role: 'Solo developer · designer',
    stack: ['JavaScript', 'HTML', 'CSS', 'PWA'],
    summary:
      'A live dashboard for shared messes: who eats which meal, the mess fund, the meal rate and every member’s balance.',
    caseStudy: {
      problem:
        'Shared messes run on notebooks: who is eating lunch or dinner, who deposited what, what the bazar cost. Meal rates and balances are worked out by hand at month end, and disputes follow.',
      solution:
        'An installable Bangla web app. Members switch each meal on or off (with guests) until a daily cut-off, see today’s menu, and track deposits and expenses. A fund gauge, the current meal rate, a month-end rate projection from recent spending, bazar duty and notifications keep everyone on the same page. Separate desktop and mobile layouts, with statements and exports.',
      result:
        'Every member sees the same live numbers (meal status, mess fund, meal rate and what they owe), so settling the month needs no notebook arithmetic.',
    },
    links: {
      live: 'https://armansakib873.github.io/MealCalPro/index.html',
      repo: 'https://github.com/Armansakib873/MealCalPro',
    },
    media: {
      cover: {
        src: '/media/mealcalpro-dashboard.webp',
        alt: 'MealCalPro desktop dashboard: lunch and dinner meal switches, mess fund gauge, meal rate and personal balance, in Bangla',
        width: 1600,
        height: 848,
      },
      gallery: [
        {
          src: '/media/mealcalpro-mobile.webp',
          alt: 'MealCalPro mobile profile screen with wallet balance, total meals and an add-money button',
          width: 623,
          height: 1007,
        },
      ],
    },
    buildShape: { kind: 'primitive', shape: 'sphere' },
    accent: '#FFB347',
    featured: true,
  },
  {
    slug: 'labgenie',
    code: 'PROJ_02',
    title: 'labGenie',
    tagline: 'The smarter way to run your lab test calculations',
    year: 2026,
    role: 'Solo developer · domain expert',
    stack: ['JavaScript', 'HTML', 'CSS', 'PWA'],
    summary:
      '62 clinical-lab calculators and a printable lab-report builder in one searchable, installable app.',
    caseStudy: {
      problem:
        'Bench staff repeat the same calculations many times a shift (dilutions, anticoagulant volumes, LDL, eGFR, osmolal gap) on paper or phone calculators, and still type reports by hand. Both invite transcription errors.',
      solution:
        'A searchable library of 62 calculators grouped by panel (renal, lipid and cardiac and more), including eGFR by CKD-EPI 2021, MDRD and Cockcroft-Gault, UACR, electrolyte checks and osmolality. Quick access, saved results, an SOP guidebook and dark mode. A report-template builder lays out multi-page lab reports with flags, reference ranges and a barcode, and exports to print, PDF, JPG or Word.',
      result:
        'Grew through 29 versions into one installable toolkit that covers both the calculation and the paperwork side of a lab shift.',
    },
    links: {
      live: 'https://armansakib873.github.io/labGenie/index.html',
      repo: 'https://github.com/Armansakib873/labGenie',
    },
    media: {
      cover: {
        src: '/media/labgenie-home.webp',
        alt: 'labGenie home: calculator search across 62 calculators and quick-access cards for dilution, anticoagulant, LDL, eGFR, UACR, electrolyte and osmolality',
        width: 1600,
        height: 847,
      },
      gallery: [
        {
          src: '/media/labgenie-report.webp',
          alt: 'labGenie report preview: a hematology report with CBC results, flags and reference ranges, with print, PDF, JPG, Word and share buttons (sample patient data)',
          width: 1600,
          height: 851,
        },
      ],
    },
    buildShape: { kind: 'primitive', shape: 'icosahedron' },
    accent: '#4DEBFF',
    featured: true,
  },
  {
    slug: 'buildmycv',
    code: 'PROJ_03',
    title: 'BuildMyCV',
    tagline: 'CV builder',
    year: 2026,
    role: 'Solo developer',
    stack: ['TypeScript'],
    summary: 'A CV builder that turns structured details into a clean, printable résumé.',
    caseStudy: {
      problem:
        'Making a good-looking CV usually means fighting a word processor or paying for a template.',
      solution: 'A typed CV builder: fill in sections once, get a consistent, printable layout.',
      result: 'A reusable CV pipeline. (DEMO: add real results.)',
    },
    links: {
      live: 'https://armansakib873.github.io/BuildMyCV/',
      repo: 'https://github.com/Armansakib873/BuildMyCV',
    },
    media: { cover: placeholder('BuildMyCV'), gallery: [] },
    buildShape: { kind: 'text', text: 'CV' },
    accent: '#FF8A5B',
    featured: true,
  },
  {
    slug: 'labinv',
    code: 'PROJ_04',
    title: 'LabINV',
    tagline: 'Lab consumption and inventory',
    year: 2026,
    role: 'Solo developer · domain expert',
    stack: ['JavaScript', 'HTML', 'CSS'],
    summary:
      'Tracks reagent and consumable usage so the lab knows what is running low before it runs out.',
    caseStudy: {
      problem:
        'Reagent stock was tracked in registers, so shortages were noticed late and consumption per test was hard to audit.',
      solution:
        'An inventory app that records receipts and daily consumption, shows current stock per item and flags low levels. It grew out of the earlier Reagent_stock prototype.',
      result:
        'Clear stock visibility and an audit trail for consumption. (DEMO: add real results.)',
    },
    links: { repo: 'https://github.com/Armansakib873/LabINV' },
    media: { cover: placeholder('LabINV'), gallery: [] },
    buildShape: { kind: 'primitive', shape: 'cube' },
    accent: '#B48CFF',
  },
  {
    slug: 'labroster',
    code: 'PROJ_05',
    title: 'LabRoster',
    tagline: 'Roster management for laboratory',
    year: 2026,
    role: 'Solo developer · domain expert',
    stack: ['JavaScript', 'HTML', 'CSS'],
    summary:
      'Builds fair, readable duty rosters for laboratory shifts without spreadsheet gymnastics.',
    caseStudy: {
      problem:
        'Planning rotating day, evening and night duties for lab staff by hand was slow and made fairness hard to check.',
      solution:
        'A roster tool that lays out staff against shifts, keeps the schedule readable and easy to share.',
      result: 'Rosters prepared in minutes instead of hours. (DEMO: confirm with real numbers.)',
    },
    links: { repo: 'https://github.com/Armansakib873/LabRoster' },
    media: { cover: placeholder('LabRoster'), gallery: [] },
    buildShape: { kind: 'primitive', shape: 'torus' },
    accent: '#7CF0C8',
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
