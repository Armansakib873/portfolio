/**
 * Generic hero-swarm controller for a content station: once the visitor has
 * arrived at `station`, the hero group (the particles that carried them here)
 * forms `shapeFor(index)`, turned to face the station camera, and re-forms
 * when the selected item changes.
 */
import { useEffect } from 'react';
import { useWorld } from '../state/useWorld';
import { stationFacing, type StationId } from './layout';
import { swarm, useSwarmReady } from './particles/swarmHandle';
import type { ShapeRequest } from './particles/SwarmRuntime';

/** True once the visitor stands at `station` (not while flying there). */
export function useArrivedAt(station: StationId): boolean {
  return useWorld(
    (s) => (s.state.mode === 'idle' || s.state.mode === 'detail') && s.state.station === station,
  );
}

export function useStationHero(
  station: StationId,
  index: number,
  shapeFor: (i: number) => ShapeRequest | Promise<ShapeRequest>,
  { faceCamera = true }: { faceCamera?: boolean } = {},
): void {
  const ready = useSwarmReady((s) => s.ready);
  const arrived = useArrivedAt(station);

  useEffect(() => {
    const rt = swarm.current;
    if (!ready || !rt || !arrived) return;
    let cancelled = false;
    rt.setBuild('hero', 1);
    rt.assembleGroup('hero', 1, 1);
    if (faceCamera) rt.setAngle('hero', stationFacing(station));
    void Promise.resolve(shapeFor(index)).then((shape) => {
      if (!cancelled) void rt.morphGroup('hero', shape, 2);
    });
    return () => {
      cancelled = true;
    };
    // shapeFor is a stable module-level function per station.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, arrived, index, station, faceCamera]);
}
