/**
 * The one live swarm, for systems outside the Swarm component (e.g. the
 * Assembly Line build controller). Null until the swarm has been created.
 */
import { create } from 'zustand';
import type { SwarmRuntime } from './SwarmRuntime';

export const swarm: { current: SwarmRuntime | null } = { current: null };

/** Reactive "swarm exists" flag so effects can wait for it. */
export const useSwarmReady = create<{ ready: boolean; set: (v: boolean) => void }>((set) => ({
  ready: false,
  set: (ready) => set({ ready }),
}));
