/** Switch the Assembly Line's project (also keeps an open detail panel in sync). */
import { navigateTo } from '../../app/router';
import { projects } from '../../content/projects';
import { useWorld } from '../../state/useWorld';
import { projectAt, useAssembly } from './useAssembly';

const wrap = (i: number) => ((i % projects.length) + projects.length) % projects.length;

export function stepProject(dir: 1 | -1): void {
  const next = wrap(useAssembly.getState().index + dir);
  if (useWorld.getState().state.mode === 'detail') {
    // Panel open: change the URL; the index follows the slug.
    navigateTo(`/projects/${projectAt(next).slug}`);
  } else {
    useAssembly.getState().setIndex(next);
  }
}

export function openCurrentProject(): void {
  navigateTo(`/projects/${projectAt(useAssembly.getState().index).slug}`);
}
