/** Typed schema for every piece of editable portfolio content. */

export interface Profile {
  name: string;
  shortName: string;
  wordmark: string;
  role: string;
  positioning: string;
  /** ≤ 40 words. */
  manifesto: string;
  /** ≈ 80 words. */
  bio: string;
  location: string;
  /** One line about what you're open to (contact page). */
  availability: string;
  email: string;
  links: { github: string; linkedin: string };
  headshot?: Media;
  /** Absolute origin used for canonical URLs, OG tags and the sitemap. */
  siteUrl: string;
}

export interface Media {
  src: string;
  alt: string;
  /** Intrinsic size: reserves layout space (no shift while loading). */
  width?: number;
  height?: number;
}

export type BuildShape =
  | { kind: 'primitive'; shape: 'cube' | 'sphere' | 'torus' | 'icosahedron' }
  | { kind: 'text'; text: string }
  | { kind: 'svg'; path: string }
  | { kind: 'procedural'; name: string };

export interface Project {
  slug: string;
  code: string;
  title: string;
  tagline: string;
  year: number;
  role: string;
  stack: string[];
  summary: string;
  caseStudy: { problem: string; solution: string; result: string };
  metrics?: { label: string; value: string }[];
  links: { live?: string; repo?: string };
  media: { cover: Media; gallery: Media[] };
  buildShape: BuildShape;
  accent: string;
  featured?: boolean;
}

export interface SkillGroup {
  id: string;
  label: string;
  /** Particle shape this group morphs into at the Schematics station. */
  shape: 'atom' | 'cube' | 'brackets' | 'grid';
  skills: string[];
}

export interface TimelineEntry {
  id: string;
  kind: 'work' | 'education' | 'milestone';
  title: string;
  org: string;
  place: string;
  start: string;
  end: string | null;
  points: string[];
}
