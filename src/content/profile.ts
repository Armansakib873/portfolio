import type { Profile } from './schema';

// Source: owner's CV + GitHub profile. Private details (phone, address, DOB,
// family, religion) are intentionally NOT published here.
export const profile = {
  name: 'Md. Arman Hossen',
  shortName: 'Arman Hossen',
  wordmark: 'ARMAN//FORGE',
  role: 'Medical Technologist · Lab Software Builder',
  positioning: 'I run laboratory tests by day and build the software laboratories run on.',
  manifesto:
    'I work at the bench and write code for it. Every tool here started as a real problem in a real laboratory, and was built to make results faster, safer and paperless.',
  bio: 'Medical Technologist in Laboratory Medicine with experience across CAP-accredited and ISO-certified laboratories in Dhaka and Chattogram. I specialise in laboratory automation, quality control and digital transformation, and I write my own tools when the existing ones fall short. From QC calculators and reagent inventory to staff rosters, my projects replace paper registers and fragile spreadsheets with fast, reliable web apps built for the people at the bench.',
  location: 'Dhaka, Bangladesh',
  availability: 'Open to laboratory, health-tech and software collaborations.',
  email: 'armanhossen873@gmail.com',
  links: {
    github: 'https://github.com/Armansakib873',
    linkedin: 'https://www.linkedin.com/in/mdarmanhossain-a5204a199',
  },
  headshot: {
    src: '/media/arman-hossen.webp',
    alt: 'Portrait of Md. Arman Hossen in a navy shirt',
    width: 640,
    height: 879,
  },
  // GitHub Pages project site. Change when a custom domain is set up.
  siteUrl: 'https://armansakib873.github.io/portfolio',
} satisfies Profile;
