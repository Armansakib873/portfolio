import { create } from 'zustand';

/** Boot progress shared between the benchmark, the swarm and the boot screen. */
export const useBoot = create<{ benchmarked: boolean; setBenchmarked: () => void }>((set) => ({
  benchmarked: false,
  setBenchmarked: () => set({ benchmarked: true }),
}));
