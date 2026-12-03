/** Dev-only: leva tuning panel + GPU stats. Never imported in production. */
import { StatsGl } from '@react-three/drei';
import { useControls } from 'leva';
import { useEffect } from 'react';
import { DEFAULT_TUNING, useTuning } from './tuning';

export default function DevTools() {
  const values = useControls('Look', {
    bloomIntensity: { value: DEFAULT_TUNING.bloomIntensity, min: 0, max: 4, step: 0.05 },
    bloomThreshold: { value: DEFAULT_TUNING.bloomThreshold, min: 0, max: 2, step: 0.05 },
    fogDensity: { value: DEFAULT_TUNING.fogDensity, min: 0, max: 0.06, step: 0.001 },
    coreEmissive: { value: DEFAULT_TUNING.coreEmissive, min: 0, max: 12, step: 0.1 },
  });
  const swarm = useControls('Swarm', {
    particleSize: { value: DEFAULT_TUNING.particleSize, min: 0.01, max: 0.2, step: 0.005 },
    particleIntensity: { value: DEFAULT_TUNING.particleIntensity, min: 0.2, max: 4, step: 0.05 },
    spring: { value: DEFAULT_TUNING.spring, min: 1, max: 40, step: 0.5 },
    noise: { value: DEFAULT_TUNING.noise, min: 0, max: 20, step: 0.5 },
    pointerRadius: { value: DEFAULT_TUNING.pointerRadius, min: 0.5, max: 6, step: 0.1 },
    pointerStrength: { value: DEFAULT_TUNING.pointerStrength, min: 0, max: 300, step: 5 },
    shockStrength: { value: DEFAULT_TUNING.shockStrength, min: 0, max: 400, step: 5 },
    dof: { value: DEFAULT_TUNING.dof, min: 0, max: 0.3, step: 0.005 },
  });

  useEffect(() => {
    useTuning.getState().set({ ...values, ...swarm });
  }, [values, swarm]);

  return <StatsGl className="forge-stats" />;
}
