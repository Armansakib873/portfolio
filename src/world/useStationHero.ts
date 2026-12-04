/**
 * Generic hero-swarm controller for a content station: while the visitor is
 * heading to or standing at `station`, the hero group forms `shapeFor(index)`
 * (re-morphing when the selected item changes). The Archive also rotates it.
 */
import { useEffect } from 'react';
import { useWorld } from '../state/useWorld';
import type { StationId } from './layout';
import { swarm, useSwarmReady } from './particles/swarmHandle';
import type { ShapeRequest } from './particles/SwarmRuntime';

export function useHereOrHeading(station: StationId): boolean {
  return useWorld(
    (s) => (s.state.target ?? s.state.station) === station && s.state.mode !== 'boot',
  );
}

export function useStationHero(
  station: StationId,
  index: number,
  shapeFor: (i: number) => ShapeRequest | Promise<ShapeRequest>,
): void {
  const ready = useSwarmReady((s) => s.ready);
  const active = useHereOrHeading(station);

  useEffect(() => {
    const rt = swarm.current;
    if (!ready || !rt || !active) return;
    let cancelled = false;
    rt.setBuild('hero', 1);
    rt.assembleGroup('hero', 1, 1);
    void Promise.resolve(shapeFor(index)).then((shape) => {
      if (!cancelled) void rt.morphGroup('hero', shape, 2);
    });
    return () => {
      cancelled = true;
    };
    // shapeFor is a stable module-level function per station.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, active, index, station]);

  // Leaving: drop any station-specific rotation.
  useEffect(() => {
    if (active) return;
    swarm.current?.setAngle('hero', 0);
  }, [active]);
}
