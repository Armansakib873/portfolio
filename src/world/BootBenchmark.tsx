/** Times the first frames of the live world and settles the quality tier. */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { cachedTier, cacheTier, decideTier, SAMPLE_FRAMES, WARMUP_FRAMES } from '../lib/benchmark';
import { useQuality } from '../state/useQuality';
import { bootLog, bootReady, bootReveal } from '../ui/bootScreen';
import { useBoot } from './bootState';

/** Delay between "converge into the core" starting and the ENTER prompt. */
const READY_DELAY_MS = 1600;

function finish(note: string) {
  void bootLog(note);
  void bootLog('CONVERGING SWARM…');
  bootReveal();
  useBoot.getState().setBenchmarked();
  setTimeout(bootReady, READY_DELAY_MS);
}

export function BootBenchmark() {
  const frames = useRef<number[]>([]);
  const done = useRef(false);

  useFrame((_, delta) => {
    if (done.current) return;
    const q = useQuality.getState();
    const gpu = q.caps?.gpu ?? 'unknown';

    // Returning visitor on the same GPU, or a tier the user picked: skip timing.
    const cached = cachedTier(gpu);
    if (q.tierLocked || cached) {
      done.current = true;
      if (cached && !q.tierLocked) q.setTier(cached);
      finish(`GPU PROFILE: ${useQuality.getState().tier.toUpperCase()} (CACHED)`);
      return;
    }

    frames.current.push(delta * 1000);
    if (frames.current.length < WARMUP_FRAMES + SAMPLE_FRAMES) return;
    done.current = true;
    const sample = frames.current.slice(WARMUP_FRAMES);
    const tier = decideTier(q.tier, sample);
    if (tier) {
      q.setTier(tier);
      cacheTier(gpu, tier);
      finish(`GPU PROFILE: ${tier.toUpperCase()}`);
    } else {
      finish(`GPU PROFILE: ${q.tier.toUpperCase()} (ESTIMATED)`);
    }
  });

  return null;
}
