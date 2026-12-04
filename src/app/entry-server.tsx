/** SSR entry used at build time by scripts/prerender.mjs (and scripts/og.mjs). */
import { renderToString } from 'react-dom/server';
import { profile } from '../content/profile';
import { getProject } from '../content/projects';
import { SiteContent } from '../ui/SiteContent';
import { STATIONS } from '../world/layout';
import { getMeta, ogKey, renderHead } from './meta';
import { allPaths, parsePath } from './routes';

export function render(path: string): { html: string; head: string } {
  const route = parsePath(path);
  return { html: renderToString(<SiteContent route={route} />), head: renderHead(route) };
}

export const paths = allPaths();
export const siteUrl = profile.siteUrl;

/** Text for each route's social card image. */
export function ogCards(): { key: string; eyebrow: string; title: string; subtitle: string }[] {
  return paths.map((path) => {
    const r = parsePath(path);
    const p = r.slug ? getProject(r.slug) : undefined;
    if (p)
      return {
        key: ogKey(r),
        eyebrow: `${p.code} · ${p.year}`,
        title: p.title,
        subtitle: p.tagline,
      };
    if (r.station === 'core') {
      return {
        key: ogKey(r),
        eyebrow: profile.role,
        title: profile.name,
        subtitle: profile.positioning,
      };
    }
    const st = STATIONS[r.station];
    return {
      key: ogKey(r),
      eyebrow: `${st.code} · ${st.label}`,
      title: st.navLabel,
      subtitle: getMeta(r).description.split('. ')[0] ?? '',
    };
  });
}

export const wordmark = profile.wordmark;
