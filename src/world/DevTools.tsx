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

  useEffect(() => {
    useTuning.getState().set(values);
  }, [values]);

  return <StatsGl className="forge-stats" />;
}
