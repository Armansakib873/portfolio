/**
 * Drives the swarm through the world's moments:
 * boot cloud → (world ready) compress into the core → (ENTER) burst out into
 * the Core Hall: name/role text, orbit ring around the core, ambient dust.
 * The hero group then follows the visitor: when a flight starts it streams
 * to the destination station and forms that station's shape.
 * Also routes core pulses into scene-wide shockwaves.
 */
import { useEffect, type RefObject } from 'react';
import { Vector3 } from 'three';
import { prefersReducedMotion } from '../../lib/device';
import { useWorld } from '../../state/useWorld';
import { onPulse } from '../events';
import { AMBIENT_DUST, CORE_RING, CORE_SEED, heroIdentity, stationHero } from './scenes';
import type { SwarmRuntime } from './SwarmRuntime';

const origin = new Vector3();

export function useSwarmDirector(
  runtime: RefObject<SwarmRuntime | null>,
  ready: boolean,
  bootDone: boolean,
): void {
  const entered = useWorld((s) => s.state.mode !== 'boot');
  // Where the visitor is heading (or is): the hero shape lives there.
  const station = useWorld((s) => s.state.target ?? s.state.station);

  // Boot: once the world is ready, pull the swarm into the core.
  useEffect(() => {
    const rt = runtime.current;
    if (!ready || !bootDone || !rt || entered) return;
    const fast = prefersReducedMotion();
    void rt.morphGroup('hero', CORE_SEED, fast ? 0.6 : 2.8);
    void rt.morphGroup('core', CORE_SEED, fast ? 0.6 : 2.4);
    rt.assembleGroup('hero', 1, fast ? 0.6 : 3);
    rt.assembleGroup('core', 1, fast ? 0.6 : 2.5);
    void rt.morphGroup('ambient', AMBIENT_DUST, 1);
    rt.assembleGroup('ambient', 0.05, 2);
    rt.setSpin('ambient', 0.02);
  }, [runtime, ready, bootDone, entered]);

  // Enter: the core ring and ambient dust settle once.
  useEffect(() => {
    const rt = runtime.current;
    if (!ready || !rt || !entered) return;
    void rt.morphGroup('core', CORE_RING, 2);
    rt.assembleGroup('core', 1, 1);
    rt.setSpin('core', 0.35);
    void rt.morphGroup('ambient', AMBIENT_DUST, 1);
    rt.assembleGroup('ambient', 0.05, 2);
    rt.setSpin('ambient', 0.02);
  }, [runtime, ready, entered]);

  // Hero follows the visitor's destination; morph time ≈ flight time so the
  // swarm streams across the hall alongside the camera.
  useEffect(() => {
    const rt = runtime.current;
    if (!ready || !rt || !entered) return;
    // The Assembly Line drives the hero itself (build sequence).
    if (station === 'assembly') return;
    let cancelled = false;
    rt.setBuild('hero', 1);
    rt.assembleGroup('hero', 1, 1);
    if (station === 'core') {
      void heroIdentity().then((identity) => {
        if (!cancelled) void rt.morphGroup('hero', identity, 2.6);
      });
    } else {
      void rt.morphGroup('hero', stationHero(station), 2.2);
    }
    return () => {
      cancelled = true;
    };
  }, [runtime, ready, entered, station]);

  // Core pulse → a wide, slow shockwave that rolls through the whole hall.
  useEffect(
    () =>
      onPulse((e) => {
        origin.set(...e.origin);
        runtime.current?.shock({
          origin,
          strength: 55 * e.strength,
          speed: 16,
          decay: 0.7,
          width: 1.8,
        });
      }),
    [runtime],
  );
}
