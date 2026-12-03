import { create } from 'zustand';

/**
 * Live-tunable look values. Defaults ship to production; in dev the leva
 * panel (DevTools.tsx) writes into this store.
 */
export interface Tuning {
  bloomIntensity: number;
  bloomThreshold: number;
  fogDensity: number;
  coreEmissive: number;
  particleSize: number;
  particleIntensity: number;
  spring: number;
  noise: number;
  pointerRadius: number;
  pointerStrength: number;
  shockStrength: number;
  dof: number;
}

export const DEFAULT_TUNING: Tuning = {
  bloomIntensity: 1.1,
  bloomThreshold: 1,
  fogDensity: 0.018,
  coreEmissive: 4,
  particleSize: 0.045,
  particleIntensity: 0.9,
  spring: 9,
  noise: 5,
  pointerRadius: 2.2,
  pointerStrength: 90,
  shockStrength: 45,
  dof: 0.06,
};

export const useTuning = create<Tuning & { set: (t: Partial<Tuning>) => void }>((set) => ({
  ...DEFAULT_TUNING,
  set: (t) => set(t),
}));
