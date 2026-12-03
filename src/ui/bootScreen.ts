/**
 * Controller for the static boot screen in index.html. The markup is plain
 * HTML so it paints before any JS; this module only updates the log and
 * wires the ENTER button once the world is ready.
 */
import { useAudio } from '../state/useAudio';
import { useWorld } from '../state/useWorld';

const $ = (id: string) => document.getElementById(id);

export function bootLog(line: string): void {
  const log = $('boot-log');
  if (!log) return;
  const li = document.createElement('li');
  li.textContent = line;
  log.appendChild(li);
}

export function bootReady(): void {
  bootLog('CORE ONLINE');
  const btn = $('boot-enter') as HTMLButtonElement | null;
  if (!btn) return;
  btn.hidden = false;
  btn.focus();
  btn.addEventListener(
    'click',
    () => {
      useAudio.getState().unlock();
      useWorld.getState().dispatch({ type: 'ENTER' });
      document.documentElement.classList.add('entered');
    },
    { once: true },
  );
}

/** Skip-3D button lives outside React so it is the first focusable element. */
export function wireSkip3d(onSkip: () => void): void {
  $('skip-3d')?.addEventListener('click', onSkip);
}
