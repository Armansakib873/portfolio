/**
 * Tiny History API router. The world FSM is the source of truth; the URL
 * mirrors it, and back/forward translate into FSM events.
 */
import { useWorld } from '../state/useWorld';
import { getMeta } from './meta';
import { normalizePath, parsePath, routeToPath, stateToRoute, stripBase, withBase } from './routes';

let fromHistory = false;

/** Navigate to a path as if the user clicked a link. */
export function navigateTo(path: string): void {
  const { dispatch, state } = useWorld.getState();
  const r = parsePath(path);
  if (r.slug) dispatch({ type: 'OPEN', slug: r.slug });
  else if (state.mode === 'detail' && r.station === state.station) dispatch({ type: 'CLOSE' });
  else dispatch({ type: 'GO', to: r.station });
}

export function initRouter(): () => void {
  const onPop = () => {
    fromHistory = true;
    navigateTo(stripBase(location.pathname));
    fromHistory = false;
  };
  window.addEventListener('popstate', onPop);

  const unsub = useWorld.subscribe((s, prev) => {
    if (s.state === prev.state) return;
    const route = stateToRoute(s.state);
    const path = routeToPath(route);
    document.title = getMeta(route).title;
    if (normalizePath(stripBase(location.pathname)) === path) return;
    if (fromHistory) history.replaceState(null, '', withBase(path));
    else history.pushState(null, '', withBase(path));
  });

  return () => {
    window.removeEventListener('popstate', onPop);
    unsub();
  };
}
