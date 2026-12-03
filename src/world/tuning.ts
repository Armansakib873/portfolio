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
}

export const DEFAULT_TUNING: Tuning = {
  bloomIntensity: 1.1,
  bloomThreshold: 1,
  fogDensity: 0.018,
  coreEmissive: 4,
};

export const useTuning = create<Tuning & { set: (t: Partial<Tuning>) => void }>((set) => ({
  ...DEFAULT_TUNING,
  set: (t) => set(t),
}));
