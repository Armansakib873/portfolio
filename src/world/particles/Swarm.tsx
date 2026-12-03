/** Mounts the world's single particle swarm and wires input + the demo loop. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { FloatType, HalfFloatType } from 'three';
import { TIER_SETTINGS } from '../../lib/device';
import { useQuality } from '../../state/useQuality';
import { useWorld } from '../../state/useWorld';
import { useTuning } from '../tuning';
import { CLOUD, demoSequence } from './demoShapes';
import { SwarmRuntime } from './SwarmRuntime';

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
  const entered = useWorld((s) => s.state.mode !== 'boot');
  const tier = useQuality((s) => s.tier);

  // Create / dispose the runtime and attach it to the scene.
  useEffect(() => {
    const { gl, scene } = get();
    const floatRT = useQuality.getState().caps?.floatRT ?? false;
    const type = floatRT ? FloatType : HalfFloatType;
    let rt: SwarmRuntime | null = null;
    let cancelled = false;
    void SwarmRuntime.create(gl, type, sizeForTier(), CLOUD).then((r) => {
      if (cancelled) return r.dispose();
      rt = r;
      runtime.current = r;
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

  // Demo loop: assemble after ENTER, then cycle through the demo shapes.
  useEffect(() => {
    if (!ready || !entered) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void demoSequence().then((seq) => {
      let i = 0;
      const next = () => {
        const rt = runtime.current;
        const step = seq[i % seq.length];
        if (stop || !rt || !step) return;
        void rt.morphTo(step.shape);
        if (i === 0) rt.assemble(1, 2.5);
        i++;
        timer = setTimeout(next, (step.hold + 2.2) * 1000);
      };
      next();
    });
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [ready, entered]);

  useFrame((state, delta) => {
    const rt = runtime.current;
    if (!rt) return;
    // Clamp dt so a stalled tab or frame spike can't explode the simulation.
    const dt = Math.min(delta, 1 / 30);
    const h = state.size.height * state.viewport.dpr;
    rt.update(dt, state.clock.elapsedTime, state.camera, h, useTuning.getState());
    frames.current++;
    if (frames.current % 60 === 0)
      report(rt, document.documentElement.dataset.sim ?? '', frames.current);
  });

  return null;
}
