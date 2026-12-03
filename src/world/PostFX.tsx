/**
 * Tiered post-processing (plan 6.6). Bloom uses an HDR threshold of ~1.0 so
 * only materials with emissive > 1 (toneMapped=false) glow: selective bloom
 * without a second render pass. Order: bloom → CA → grain → vignette.
 * No screen-space DOF: particles don't write depth, so a depth-based blur
 * smears them using the floor's depth. Particles get their own DOF in
 * render.vert.glsl instead; high tier spends its budget on particles and DPR.
 */
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Noise,
  Vignette,
} from '@react-three/postprocessing';
import { useFrame } from '@react-three/fiber';
import { Vector2 } from 'three';
import type { Tier } from '../lib/device';
import { flight } from './flight';
import { useTuning } from './tuning';

// The effect keeps a reference to this vector, so mutating it per frame
// animates the aberration without re-rendering the composer.
const caOffset = new Vector2(0.0006, 0.0004);

/** Chromatic aberration: barely there at rest, spikes mid-flight. */
function useAberrationSpike() {
  useFrame(() => {
    const k = 1 + flight.warp * 7;
    caOffset.set(0.0006 * k, 0.0004 * k);
  });
}

export function PostFX({ tier }: { tier: Tier }) {
  const intensity = useTuning((s) => s.bloomIntensity);
  const threshold = useTuning((s) => s.bloomThreshold);
  useAberrationSpike();
  if (tier === 'fallback') return null;

  if (tier === 'low') {
    return (
      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={threshold}
          intensity={intensity}
          resolutionScale={0.5}
        />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={threshold} intensity={intensity} />
      <ChromaticAberration offset={caOffset} radialModulation={false} modulationOffset={0} />
      <Noise opacity={0.035} premultiply />
      <Vignette offset={0.3} darkness={0.75} />
    </EffectComposer>
  );
}
