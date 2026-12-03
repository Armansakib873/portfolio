import { create } from 'zustand';
import { KEYS, storage } from '../lib/storage';

/**
 * Audio preferences. The synth engine arrives in Phase 7; this store only
 * remembers the choice. Sound stays off until the first user gesture.
 */
interface AudioStore {
  soundOn: boolean;
  /** An AudioContext may only start after a user gesture. */
  unlocked: boolean;
  toggle: () => void;
  unlock: () => void;
}

export const useAudio = create<AudioStore>((set, get) => ({
  soundOn: storage.get(KEYS.sound) === 'on',
  unlocked: false,
  toggle: () => {
    const soundOn = !get().soundOn;
    storage.set(KEYS.sound, soundOn ? 'on' : 'off');
    set({ soundOn, unlocked: true });
  },
  unlock: () => set({ unlocked: true }),
}));
