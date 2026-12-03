/**
 * Tiered post-processing. Bloom uses an HDR threshold of ~1.0 so only
 * materials with emissive > 1 (toneMapped=false) glow: selective bloom
 * without a second render pass.
 */
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import type { Tier } from '../lib/device';
import { useTuning } from './tuning';

export function PostFX({ tier }: { tier: Tier }) {
  const intensity = useTuning((s) => s.bloomIntensity);
  const threshold = useTuning((s) => s.bloomThreshold);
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
      <Noise opacity={0.035} premultiply />
      <Vignette offset={0.3} darkness={0.75} />
    </EffectComposer>
  );
}
