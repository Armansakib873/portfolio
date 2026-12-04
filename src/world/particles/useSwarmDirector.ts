/**
 * Drives the swarm through the world's moments:
 * boot cloud → (world ready) compress into the core → (ENTER) burst out into
 * the Core Hall: name/role text, orbit ring around the core, ambient dust.
 * Flights: the hero swarm becomes a tunnel along the flight path and carries
 * the visitor; at an outer station the station's own controller then builds
 * its content from those particles. Away from the hub the core ring folds
 * into the core so it never competes with the station in view.
 * Also routes core pulses into scene-wide shockwaves.
 */
import { useEffect, type RefObject } from 'react';
import { Vector3 } from 'three';
import { prefersReducedMotion } from '../../lib/device';
import { useWorld } from '../../state/useWorld';
import { onPulse } from '../events';
import { AMBIENT_DUST, CORE_RING, CORE_SEED, heroIdentity } from './scenes';
import type { SwarmRuntime } from './SwarmRuntime';
import { tunnelShape } from './transitTunnel';

const origin = new Vector3();
/** Ambient dust: mostly held in place (high assemble = little turbulence), slow drift. */
const DUST_ASSEMBLE = 0.3;
const DUST_SPIN = 0.006;

export function useSwarmDirector(
  runtime: RefObject<SwarmRuntime | null>,
  ready: boolean,
  bootDone: boolean,
): void {
  const entered = useWorld((s) => s.state.mode !== 'boot');
  const mode = useWorld((s) => s.state.mode);
  const from = useWorld((s) => s.state.station);
  const target = useWorld((s) => s.state.target);
  // Where the visitor is heading (or is).
  const dest = target ?? from;
  const atCore = (mode === 'idle' || mode === 'detail') && from === 'core';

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
    rt.assembleGroup('ambient', DUST_ASSEMBLE, 2);
    rt.setSpin('ambient', DUST_SPIN);
  }, [runtime, ready, bootDone, entered]);

  // Core ring: open at the hub, folded into the core everywhere else.
  useEffect(() => {
    const rt = runtime.current;
    if (!ready || !rt || !entered) return;
    rt.assembleGroup('core', 1, 1);
    if (dest === 'core') {
      void rt.morphGroup('core', CORE_RING, 2);
      rt.setSpin('core', 0.35);
    } else {
      void rt.morphGroup('core', CORE_SEED, 1.6);
      rt.setSpin('core', 0);
    }
    void rt.morphGroup('ambient', AMBIENT_DUST, 1);
    rt.assembleGroup('ambient', DUST_ASSEMBLE, 2);
    rt.setSpin('ambient', DUST_SPIN);
  }, [runtime, ready, entered, dest]);

  // Flight: the hero swarm forms a tunnel along the camera's path.
  useEffect(() => {
    const rt = runtime.current;
    if (!ready || !rt || mode !== 'transit' || !target || prefersReducedMotion()) return;
    rt.setBuild('hero', 1);
    rt.setAngle('hero', 0);
    rt.assembleGroup('hero', 1, 0.4);
    void rt.morphGroup('hero', tunnelShape(from, target), 0.9);
  }, [runtime, ready, mode, from, target]);

  // Arrived at the core: name and role.
  useEffect(() => {
    const rt = runtime.current;
    if (!ready || !rt || !atCore) return;
    let cancelled = false;
    rt.setBuild('hero', 1);
    rt.setAngle('hero', 0);
    rt.assembleGroup('hero', 1, 1);
    void heroIdentity().then((identity) => {
      if (!cancelled) void rt.morphGroup('hero', identity, 2.2);
    });
    return () => {
      cancelled = true;
    };
  }, [runtime, ready, atCore]);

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
