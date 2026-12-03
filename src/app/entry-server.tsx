/** SSR entry used only by scripts/prerender.mjs at build time. */
import { renderToString } from 'react-dom/server';
import { profile } from '../content/profile';
import { SiteContent } from '../ui/SiteContent';
import { renderHead } from './meta';
import { allPaths, parsePath } from './routes';

export function render(path: string): { html: string; head: string } {
  const route = parsePath(path);
  return { html: renderToString(<SiteContent route={route} />), head: renderHead(route) };
}

export const paths = allPaths();
export const siteUrl = profile.siteUrl;
