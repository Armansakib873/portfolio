/** Per-route <head> metadata: title, description, canonical, social cards, JSON-LD. */
import { profile } from '../content/profile';
import { getProject, projects } from '../content/projects';
import { skillGroups } from '../content/skills';
import { STATIONS } from '../world/layout';
import { routeToPath, type Route } from './routes';

export interface Meta {
  title: string;
  description: string;
  canonical: string;
  /** Social card image (absolute URL). */
  image: string;
  imageAlt: string;
}

/** Key of the generated social image for a route (see scripts/og.mjs). */
export function ogKey(r: Route): string {
  if (r.slug) return `project-${r.slug}`;
  return r.station === 'core' ? 'home' : r.station;
}

const STATION_DESCRIPTIONS = {
  assembly: () =>
    `Projects by ${profile.shortName}: ${projects.map((p) => p.title).join(', ')}. Lab software built from real problems at the bench.`,
  schematics: () =>
    `Skills of ${profile.shortName}: ${skillGroups.map((g) => g.label).join(', ')}.`,
  archive: () => profile.bio,
  comms: () => `Contact ${profile.name}. ${profile.availability}`,
} as const;

export function getMeta(r: Route): Meta {
  const canonical = profile.siteUrl + routeToPath(r);
  const image = `${profile.siteUrl}/og/${ogKey(r)}.png`;
  const project = r.slug ? getProject(r.slug) : undefined;
  if (project) {
    return {
      title: `${project.title} · ${profile.shortName}`,
      description: `${project.tagline}. ${project.summary}`,
      canonical,
      image,
      imageAlt: `${project.title}: ${project.tagline}`,
    };
  }
  if (r.station === 'core') {
    return {
      title: `${profile.name} · ${profile.role}`,
      description: `${profile.positioning} ${profile.manifesto}`,
      canonical,
      image,
      imageAlt: `${profile.name}, ${profile.role}`,
    };
  }
  const st = STATIONS[r.station];
  return {
    title: `${st.navLabel} · ${profile.shortName}`,
    description: STATION_DESCRIPTIONS[r.station](),
    canonical,
    image,
    imageAlt: `${st.navLabel}, ${profile.name}`,
  };
}

/** schema.org structured data: Person on every page, plus the project on project pages. */
export function jsonLd(r: Route): object[] {
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.role,
    description: profile.positioning,
    url: profile.siteUrl,
    sameAs: [profile.links.github, profile.links.linkedin],
    address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' },
  };
  const project = r.slug ? getProject(r.slug) : undefined;
  if (!project) return [person];
  return [
    person,
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: project.title,
      description: `${project.tagline}. ${project.summary}`,
      programmingLanguage: project.stack,
      dateCreated: String(project.year),
      author: { '@type': 'Person', name: profile.name, url: profile.siteUrl },
      ...(project.links.repo ? { codeRepository: project.links.repo } : {}),
      url: profile.siteUrl + routeToPath(r),
    },
  ];
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderHead(r: Route): string {
  const m = getMeta(r);
  // JSON inside <script>: escape "<" so content can never close the tag.
  const ld = jsonLd(r)
    .map(
      (o) =>
        `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`,
    )
    .join('\n    ');
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="author" content="${esc(profile.name)}" />`,
    `<link rel="canonical" href="${esc(m.canonical)}" />`,
    `<meta property="og:type" content="${r.slug ? 'article' : 'website'}" />`,
    `<meta property="og:site_name" content="${esc(profile.name)}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(m.canonical)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(m.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(m.image)}" />`,
    ld,
  ].join('\n    ');
}
