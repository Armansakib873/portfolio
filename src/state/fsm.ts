/**
 * World navigation state machine. Pure and framework-free so it can be unit
 * tested and shared by the 3D world, the router and the content layer.
 */
import type { StationId } from '../world/layout';

export type Mode = 'boot' | 'idle' | 'transit' | 'detail';

export interface WorldState {
  mode: Mode;
  /** Station the camera is at (or left from, during transit). */
  station: StationId;
  /** Destination during transit. */
  target: StationId | null;
  /** Open project (detail mode) or the project to open on arrival. */
  slug: string | null;
  /** Last destination requested during a flight; runs on arrival. */
  queued: StationId | null;
}

export type WorldEvent =
  | { type: 'ENTER' }
  | { type: 'GO'; to: StationId }
  | { type: 'ARRIVE' }
  | { type: 'OPEN'; slug: string }
  | { type: 'CLOSE' }
  | { type: 'BACK' };

export function initialState(station: StationId, slug: string | null = null): WorldState {
  return { mode: 'boot', station, target: null, slug, queued: null };
}

const transit = (s: WorldState, to: StationId, slug: string | null = null): WorldState => ({
  ...s,
  mode: 'transit',
  target: to,
  slug,
  queued: null,
});

export function reduce(s: WorldState, e: WorldEvent): WorldState {
  switch (s.mode) {
    case 'boot':
      if (e.type === 'ENTER') return { ...s, mode: s.slug ? 'detail' : 'idle' };
      // Deep links / history changes before entering just retarget the start point.
      if (e.type === 'GO') return { ...s, station: e.to, slug: null };
      if (e.type === 'OPEN') return { ...s, station: 'assembly', slug: e.slug };
      if (e.type === 'CLOSE') return { ...s, slug: null };
      return s;

    case 'idle':
      if (e.type === 'GO') return e.to === s.station ? s : transit(s, e.to);
      if (e.type === 'OPEN') {
        return s.station === 'assembly'
          ? { ...s, mode: 'detail', slug: e.slug }
          : transit(s, 'assembly', e.slug);
      }
      if (e.type === 'BACK' && s.station !== 'core') return transit(s, 'core');
      return s;

    case 'transit': {
      if (e.type === 'GO') {
        return { ...s, queued: e.to === s.target ? null : e.to, slug: null };
      }
      if (e.type === 'OPEN') return { ...s, queued: 'assembly', slug: e.slug };
      if (e.type === 'ARRIVE' && s.target) {
        const arrived: WorldState = { ...s, station: s.target, target: null };
        if (s.queued && s.queued !== arrived.station) {
          return transit(arrived, s.queued, s.slug);
        }
        if (arrived.slug && arrived.station === 'assembly') {
          return { ...arrived, mode: 'detail', queued: null };
        }
        return { ...arrived, mode: 'idle', slug: null, queued: null };
      }
      return s;
    }

    case 'detail':
      if (e.type === 'CLOSE' || e.type === 'BACK') return { ...s, mode: 'idle', slug: null };
      if (e.type === 'OPEN') return { ...s, slug: e.slug };
      if (e.type === 'GO')
        return e.to === s.station ? { ...s, mode: 'idle', slug: null } : transit(s, e.to);
      return s;
  }
}
