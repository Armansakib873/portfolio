import { create } from 'zustand';
import { KEYS, storage } from '../lib/storage';

/**
 * Audio preferences (persisted). The engine (src/audio) follows this store;
 * no AudioContext exists until the first user gesture sets `unlocked`.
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
