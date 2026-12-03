import { create } from 'zustand';
import { projects } from '../../content/projects';

/** Which project the Assembly Line shows, and whether its build has finished. */
interface AssemblyStore {
  index: number;
  built: boolean;
  setIndex: (i: number) => void;
  setBuilt: (b: boolean) => void;
}

export const useAssembly = create<AssemblyStore>((set) => ({
  index: 0,
  built: false,
  setIndex: (i) => {
    const n = projects.length;
    set({ index: ((i % n) + n) % n });
  },
  setBuilt: (built) => set({ built }),
}));

export const projectAt = (i: number) => projects[i] ?? projects[0]!;
export const indexOfSlug = (slug: string) =>
  Math.max(
    0,
    projects.findIndex((p) => p.slug === slug),
  );
