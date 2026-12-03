import type { SkillGroup } from './schema';

// Source: owner's CV ("Technical Expertise") + GitHub languages.
export const skillGroups = [
  {
    id: 'lab',
    label: 'Laboratory Medicine',
    shape: 'atom',
    skills: [
      'Biochemistry',
      'Immunology & serology',
      'ELISA',
      'Microbiology',
      'Clinical pathology',
      'Blood transfusion',
      'Quality control (CAP / ISO)',
    ],
  },
  {
    id: 'instruments',
    label: 'Lab Instruments',
    shape: 'cube',
    skills: [
      'Siemens ADVIA 1800',
      'Dimension EXL 200',
      'ADVIA Centaur XP',
      'MAGLUMI',
      'Sysmex XN',
      'Bio-Rad Variant II Turbo',
      'BD BACTEC FX40',
    ],
  },
  {
    id: 'software',
    label: 'Software',
    shape: 'brackets',
    skills: [
      'JavaScript',
      'TypeScript',
      'HTML & CSS',
      'Laboratory information systems',
      'QC management tools',
      'Automated data validation',
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    shape: 'grid',
    skills: [
      'Google Sheets & Docs',
      'Microsoft Excel & Word',
      'Git & GitHub',
      'Lab automation software',
    ],
  },
] satisfies SkillGroup[];
