/** Mounts the world's single particle swarm and wires input + the director. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { FloatType, HalfFloatType, Vector3 } from 'three';
import { TIER_SETTINGS } from '../../lib/device';
import { useQuality } from '../../state/useQuality';
import { useBoot } from '../bootState';
import { useTuning } from '../tuning';
import { BOOT_CLOUD } from './scenes';
import { assemblyBus } from '../assembly/bus';
import { flight, wheel } from '../flight';
import { STATIONS } from '../layout';
import { neighborStation } from '../useWorldInput';
import { useWorld } from '../../state/useWorld';
import { swarm, useSwarmReady } from './swarmHandle';
import { SwarmRuntime } from './SwarmRuntime';
import { useSwarmDirector } from './useSwarmDirector';

/** How far (world units) the swarm leans toward the next station at full pull. */
const PULL_DISTANCE = 7;
const pullTmp = new Vector3();

/**
 * Scroll pull: decay the accumulated scroll when the wheel rests, and turn it
 * into an offset from the hero swarm toward the next/previous station.
 */
function updatePull(rt: SwarmRuntime, dt: number): void {
  if (performance.now() - wheel.last > wheel.HOLD_MS) wheel.acc *= Math.exp(-dt * 2);
  const amount = Math.min(1, Math.abs(wheel.acc) / wheel.THRESHOLD);
  const idle = useWorld.getState().state.mode === 'idle';
  if (idle && amount > 0.002) {
    const [x, , z] = STATIONS[neighborStation(wheel.acc > 0 ? 1 : -1)].position;
    pullTmp
      .set(x, 4, z)
      .sub(rt.heroCenter)
      .normalize()
      .multiplyScalar(amount * PULL_DISTANCE);
  } else {
    pullTmp.set(0, 0, 0);
  }
  flight.pull.copy(pullTmp);
  rt.setPull(pullTmp);
}

function sizeForTier(): number {
  const tier = useQuality.getState().tier;
  return Math.sqrt(TIER_SETTINGS[tier === 'fallback' ? 'low' : tier].particles);
}

/** Diagnostics on <html data-*> for smoke tests and real-device debugging. */
function report(rt: SwarmRuntime, simType: string, frames: number) {
  const d = document.documentElement.dataset;
  d.particles = String(rt.count);
  d.sim = simType;
  d.frames = String(frames);
}

export function Swarm() {
  const get = useThree((s) => s.get);
  const runtime = useRef<SwarmRuntime | null>(null);
  const frames = useRef(0);
  const [ready, setReady] = useState(false);
  const tier = useQuality((s) => s.tier);
  const benchmarked = useBoot((s) => s.benchmarked);
  useSwarmDirector(runtime, ready, benchmarked);

  // Create / dispose the runtime and attach it to the scene.
  useEffect(() => {
    const { gl, scene } = get();
    const floatRT = useQuality.getState().caps?.floatRT ?? false;
    const type = floatRT ? FloatType : HalfFloatType;
    let rt: SwarmRuntime | null = null;
    let cancelled = false;
    void SwarmRuntime.create(gl, type, sizeForTier(), BOOT_CLOUD).then((r) => {
      if (cancelled) return r.dispose();
      rt = r;
      runtime.current = r;
      swarm.current = r;
      useSwarmReady.getState().set(true);
      scene.add(r.points);
      report(r, floatRT ? 'float' : 'half', 0);
      setReady(true);
    });
    return () => {
      cancelled = true;
      if (rt) {
        scene.remove(rt.points);
        rt.dispose();
      }
      runtime.current = null;
      swarm.current = null;
      useSwarmReady.getState().set(false);
    };
  }, [get]);

  // Live particle-count change when the quality tier changes.
  useEffect(() => {
    void runtime.current?.resize(sizeForTier());
  }, [tier, ready]);

  // Pointer force field + click shockwave, in canvas NDC.
  useEffect(() => {
    const el = get().gl.domElement;
    const ndc = (e: PointerEvent): [number, number] => {
      const r = el.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1];
    };
    const move = (e: PointerEvent) => runtime.current?.setPointer(...ndc(e));
    const leave = () => runtime.current?.clearPointer();
    const down = (e: PointerEvent) => {
      runtime.current?.setPointer(...ndc(e));
      runtime.current?.shock();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', down);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down);
    };
  }, [get]);

  useFrame((state, delta) => {
    const rt = runtime.current;
    if (!rt) return;
    // Clamp dt so a stalled tab or frame spike can't explode the simulation.
    const dt = Math.min(delta, 1 / 30);
    const h = state.size.height * state.viewport.dpr;
    rt.setEmitters(assemblyBus.emitters);
    updatePull(rt, dt);
    rt.update(dt, state.clock.elapsedTime, state.camera, h, useTuning.getState());
    frames.current++;
    if (frames.current % 60 === 0) {
      report(rt, document.documentElement.dataset.sim ?? '', frames.current);
    }
  });

  return null;
}
