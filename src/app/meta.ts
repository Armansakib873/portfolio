/** Per-route <head> metadata, used by prerender and by client navigation. */
import { profile } from '../content/profile';
import { getProject } from '../content/projects';
import { STATIONS } from '../world/layout';
import { routeToPath, type Route } from './routes';

export interface Meta {
  title: string;
  description: string;
  canonical: string;
}

export function getMeta(r: Route): Meta {
  const canonical = profile.siteUrl + routeToPath(r);
  const project = r.slug ? getProject(r.slug) : undefined;
  if (project) {
    return {
      title: `${project.title} · ${profile.shortName}`,
      description: `${project.tagline}. ${project.summary}`,
      canonical,
    };
  }
  if (r.station === 'core') {
    return {
      title: `${profile.name} · ${profile.role}`,
      description: profile.positioning,
      canonical,
    };
  }
  const st = STATIONS[r.station];
  return {
    title: `${st.navLabel} · ${profile.shortName}`,
    description: `${st.navLabel} of ${profile.name}, ${profile.role}.`,
    canonical,
  };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderHead(r: Route): string {
  const m = getMeta(r);
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${esc(m.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(m.canonical)}" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join('\n    ');
}
