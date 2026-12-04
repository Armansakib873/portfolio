/**
 * Project build sequence (plan 6.4), driven by `projects.ts`:
 *   (arrival)     → the tunnel particles that carried the visitor are the material
 *   disassemble   → they loosen into a cloud
 *   reach         → new target shape loaded, build line at the bottom, arms reach
 *   build         → build line rises 0 → 1, particles flow tip → surface
 *   retract/idle  → flash, HUD card, arms fold away
 * Switching project mid-build cancels cleanly and starts from the current
 * particle positions (no reset).
 */
import gsap from 'gsap';
import { useEffect } from 'react';
import { Vector3 } from 'three';
import { prefersReducedMotion } from '../../lib/device';
import { useWorld } from '../../state/useWorld';
import { stationFacing } from '../layout';
import { swarm, useSwarmReady } from '../particles/swarmHandle';
import { assemblyBus } from './bus';
import { buildCenter, projectShape } from './projectShapes';
import { indexOfSlug, projectAt, useAssembly } from './useAssembly';

const flashOrigin = new Vector3();

function sleep(ms: number, isCancelled: () => boolean): Promise<boolean> {
  return new Promise((r) => setTimeout(() => r(!isCancelled()), ms));
}

export function useBuildController(): void {
  const ready = useSwarmReady((s) => s.ready);
  const mode = useWorld((s) => s.state.mode);
  const station = useWorld((s) => s.state.station);
  const slug = useWorld((s) => s.state.slug);
  const index = useAssembly((s) => s.index);
  const at = (mode === 'idle' || mode === 'detail') && station === 'assembly';

  // Deep links and the detail panel pick the project.
  useEffect(() => {
    if (slug) useAssembly.getState().setIndex(indexOfSlug(slug));
  }, [slug]);

  // Build whenever we're here and the project changes.
  useEffect(() => {
    const rt = swarm.current;
    if (!ready || !rt || !at) return;
    let cancelled = false;
    const isCancelled = () => cancelled;
    const fast = prefersReducedMotion();
    let tween: gsap.core.Tween | null = null;
    const bus = assemblyBus;
    const { setBuilt } = useAssembly.getState();

    const run = async () => {
      setBuilt(false);
      const ps = await projectShape(projectAt(index));
      if (cancelled) return;
      bus.center.set(...buildCenter());
      // Text shapes (e.g. "CV") must face the camera, not show their edge.
      rt.setAngle('hero', stationFacing('assembly'));
      bus.radius = ps.radius;
      bus.halfHeight = ps.halfHeight;

      bus.phase = 'disassemble';
      rt.assembleGroup('hero', 0.25, 0.45);
      if (!(await sleep(fast ? 150 : 550, isCancelled))) return;

      bus.phase = 'reach';
      await rt.morphGroup('hero', ps.shape, 0.05);
      if (cancelled) return;
      // Same tick as the new targets: start the print from the bottom.
      bus.build = 0;
      rt.setBuild('hero', 0);
      rt.assembleGroup('hero', 1, 0.5);
      if (!(await sleep(fast ? 150 : 700, isCancelled))) return;

      bus.phase = 'build';
      await new Promise<void>((resolve) => {
        tween = gsap.to(bus, {
          build: 1,
          duration: fast ? 0.8 : 2.6,
          ease: 'power1.inOut',
          onUpdate: () => rt.setBuild('hero', bus.build),
          onComplete: resolve,
        });
      });
      if (cancelled) return;

      rt.setBuild('hero', 1);
      bus.phase = 'retract';
      flashOrigin.copy(bus.center);
      rt.shock({ origin: flashOrigin, strength: 16, speed: 9, decay: 3.5, width: 0.7 });
      setBuilt(true);
      if (!(await sleep(1200, isCancelled))) return;
      bus.phase = 'idle';
    };
    void run();

    return () => {
      cancelled = true;
      (tween as gsap.core.Tween | null)?.kill();
      setBuilt(false);
      bus.phase = 'idle';
      bus.hover = false;
      // Leaving mid-build: release the gate so particles can follow elsewhere.
      if (bus.build < 1) {
        bus.build = 1;
        rt.setBuild('hero', 1);
      }
    };
  }, [ready, at, index]);
}
