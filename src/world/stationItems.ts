/**
 * Selected item at each content station (skills group, timeline entry,
 * contact channel). The Assembly Line keeps its own store (useAssembly).
 */
import { create } from 'zustand';
import { channels } from '../content/contact';
import { skillGroups } from '../content/skills';
import { timeline } from '../content/timeline';

export type ItemStation = 'schematics' | 'archive' | 'comms';

export const ITEM_COUNTS: Record<ItemStation, number> = {
  schematics: skillGroups.length,
  archive: timeline.length,
  comms: channels.length,
};

export const isItemStation = (s: string): s is ItemStation => s in ITEM_COUNTS;

interface ItemsStore {
  index: Record<ItemStation, number>;
  set: (s: ItemStation, i: number) => void;
  step: (s: ItemStation, dir: 1 | -1) => void;
}

const wrap = (i: number, n: number) => ((i % n) + n) % n;

export const useStationItems = create<ItemsStore>((set, get) => ({
  index: { schematics: 0, archive: 0, comms: 0 },
  set: (s, i) => set({ index: { ...get().index, [s]: wrap(i, ITEM_COUNTS[s]) } }),
  step: (s, dir) => get().set(s, get().index[s] + dir),
}));
