/** Route <-> station mapping. Shared by the client router, SSR and prerender. */
import { projects } from '../content/projects';
import type { WorldState } from '../state/fsm';
import { STATIONS, STATION_IDS, type StationId } from '../world/layout';

/**
 * Site base path without trailing slash: '' at a domain root, '/portfolio' on
 * GitHub Pages (set via BASE_PATH at build time). Internal paths never include it.
 */
export const BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/+$/, '');

/** Internal path → URL path on this host. */
export function withBase(path: string): string {
  if (!BASE) return path;
  return path === '/' ? `${BASE}/` : BASE + path;
}

/** URL path on this host → internal path. */
export function stripBase(pathname: string): string {
  if (BASE && (pathname === BASE || pathname.startsWith(`${BASE}/`))) {
    return pathname.slice(BASE.length) || '/';
  }
  return pathname;
}

export interface Route {
  station: StationId;
  slug: string | null;
}

export function normalizePath(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? '/';
  const trimmed = clean.length > 1 ? clean.replace(/\/+$/, '') : clean;
  return trimmed.replace(/\.html$/, '').replace(/\/index$/, '') || '/';
}

export function parsePath(path: string): Route {
  const p = normalizePath(path);
  const project = /^\/projects\/([a-z0-9-]+)$/.exec(p);
  if (project?.[1] && projects.some((x) => x.slug === project[1])) {
    return { station: 'assembly', slug: project[1] };
  }
  const id = STATION_IDS.find((s) => STATIONS[s].path === p);
  return { station: id ?? 'core', slug: null };
}

export function routeToPath(r: Route): string {
  return r.slug ? `/projects/${r.slug}` : STATIONS[r.station].path;
}

/** The route a world state represents (transit shows the destination). */
export function stateToRoute(s: WorldState): Route {
  if (s.mode === 'transit') return { station: s.queued ?? s.target ?? s.station, slug: s.slug };
  return { station: s.station, slug: s.mode === 'detail' || s.mode === 'boot' ? s.slug : null };
}

/** Every prerendered path. */
export function allPaths(): string[] {
  return [
    ...STATION_IDS.map((s) => STATIONS[s].path),
    ...projects.map((p) => `/projects/${p.slug}`),
  ];
}
