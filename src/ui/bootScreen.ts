/**
 * Controller for the static boot screen in index.html. The markup is plain
 * HTML so it paints before any JS; this module types out log lines, reveals
 * the world behind the log, and wires the ENTER button.
 */
import { useAudio } from '../state/useAudio';
import { useWorld } from '../state/useWorld';

const $ = (id: string) => document.getElementById(id);
const LINE_GAP_MS = 220;

let queue: Promise<void> = Promise.resolve();
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Append a log line; lines are spaced out so the log reads like it is typing. */
export function bootLog(line: string): Promise<void> {
  queue = queue.then(async () => {
    const log = $('boot-log');
    if (!log) return;
    const li = document.createElement('li');
    li.textContent = line;
    log.appendChild(li);
    await wait(LINE_GAP_MS);
  });
  return queue;
}

/** Fade the boot backdrop so the swarm compressing into the core shows through. */
export function bootReveal(): void {
  document.documentElement.classList.add('world-ready');
}

export function bootReady(): void {
  void bootLog('CORE ONLINE').then(() => {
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
  });
}

/** Skip-3D button lives outside React so it is the first focusable element. */
export function wireSkip3d(onSkip: () => void): void {
  $('skip-3d')?.addEventListener('click', onSkip);
}
