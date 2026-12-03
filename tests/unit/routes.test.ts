import { describe, expect, it } from 'vitest';
import {
  allPaths,
  normalizePath,
  parsePath,
  routeToPath,
  stateToRoute,
} from '../../src/app/routes';
import { initialState, reduce } from '../../src/state/fsm';

describe('routes', () => {
  it('normalizes trailing slashes, index.html and query strings', () => {
    expect(normalizePath('/assembly/')).toBe('/assembly');
    expect(normalizePath('/assembly/index.html')).toBe('/assembly');
    expect(normalizePath('/contact?x=1#top')).toBe('/contact');
    expect(normalizePath('/')).toBe('/');
  });

  it('maps paths to stations and projects', () => {
    expect(parsePath('/')).toEqual({ station: 'core', slug: null });
    expect(parsePath('/skills')).toEqual({ station: 'schematics', slug: null });
    expect(parsePath('/projects/labgenie')).toEqual({ station: 'assembly', slug: 'labgenie' });
  });

  it('falls back to core for unknown paths and unknown projects', () => {
    expect(parsePath('/nope')).toEqual({ station: 'core', slug: null });
    expect(parsePath('/projects/missing')).toEqual({ station: 'core', slug: null });
  });

  it('round-trips every prerendered path', () => {
    for (const p of allPaths()) expect(routeToPath(parsePath(p))).toBe(p);
  });

  it('a transit already shows the destination URL', () => {
    const s = reduce(reduce(initialState('core'), { type: 'ENTER' }), { type: 'GO', to: 'comms' });
    expect(routeToPath(stateToRoute(s))).toBe('/contact');
  });
});
