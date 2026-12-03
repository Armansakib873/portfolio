import type { Media, Project } from './schema';

// Projects picked from github.com/Armansakib873. Titles, taglines and repo links
// are real; case-study text is DEMO copy inferred from the repo descriptions.
// Rewrite each `caseStudy` with real details and add `links.live` where deployed.

const cover = (title: string): Media => ({
  src: '/media/placeholder.svg',
  alt: `Placeholder cover for ${title}`,
});

export const projects = [
  {
    slug: 'labgenie',
    code: 'PROJ_01',
    title: 'labGenie',
    tagline: 'The smarter way to run your lab test calculations',
    year: 2026,
    role: 'Solo developer · domain expert',
    stack: ['JavaScript', 'HTML', 'CSS'],
    summary:
      'A calculation companion for clinical labs: dilutions, QC statistics and derived results in one place.',
    caseStudy: {
      problem:
        'Bench staff repeat the same manual calculations (dilutions, corrections, QC statistics) many times a shift, often on paper or phone calculators, which invites transcription errors.',
      solution:
        'A focused web app with ready-made calculators for common laboratory formulas, with inputs and units laid out the way a technologist reads a request form.',
      result:
        'Faster, repeatable calculations at the bench and fewer manual errors. (DEMO: add real usage numbers.)',
    },
    links: { repo: 'https://github.com/Armansakib873/labGenie' },
    media: { cover: cover('labGenie'), gallery: [] },
    buildShape: { kind: 'primitive', shape: 'icosahedron' },
    accent: '#4DEBFF',
    featured: true,
  },
  {
    slug: 'labinv',
    code: 'PROJ_02',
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
    media: { cover: cover('LabINV'), gallery: [] },
    buildShape: { kind: 'primitive', shape: 'cube' },
    accent: '#FFB347',
    featured: true,
  },
  {
    slug: 'labroster',
    code: 'PROJ_03',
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
    media: { cover: cover('LabRoster'), gallery: [] },
    buildShape: { kind: 'primitive', shape: 'torus' },
    accent: '#7CF0C8',
  },
  {
    slug: 'mealcalpro',
    code: 'PROJ_04',
    title: 'MealCalPro',
    tagline: 'Mess meal management',
    year: 2026,
    role: 'Solo developer',
    stack: ['JavaScript', 'HTML', 'CSS'],
    summary: 'Splits shared-mess meal costs fairly: meals, deposits and balances per member.',
    caseStudy: {
      problem:
        'Shared messes track meals and bazar costs in notebooks, and month-end settlement turns into arguments.',
      solution:
        'A meal manager that records daily meals and deposits and calculates each member’s meal rate and balance automatically. It is the successor of the earlier Mealcal app.',
      result: 'Transparent month-end settlement for every member. (DEMO: add real results.)',
    },
    links: { repo: 'https://github.com/Armansakib873/MealCalPro' },
    media: { cover: cover('MealCalPro'), gallery: [] },
    buildShape: { kind: 'primitive', shape: 'sphere' },
    accent: '#B48CFF',
  },
  {
    slug: 'buildmycv',
    code: 'PROJ_05',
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
    links: { repo: 'https://github.com/Armansakib873/BuildMyCV' },
    media: { cover: cover('BuildMyCV'), gallery: [] },
    buildShape: { kind: 'text', text: 'CV' },
    accent: '#FF8A5B',
  },
] satisfies Project[];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
