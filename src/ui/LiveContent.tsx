import { useEffect } from 'react';
import { navigateTo } from '../app/router';
import { stateToRoute } from '../app/routes';
import { useWorld } from '../state/useWorld';
import { SiteContent } from './SiteContent';

/** Client wrapper: binds the content layer to the world state. */
export function LiveContent() {
  const state = useWorld((s) => s.state);
  const route = stateToRoute(state);
  const key = route.slug ?? route.station;

  // In simple mode each "page" should start at the top, like a real navigation.
  useEffect(() => {
    if (document.documentElement.classList.contains('simple')) window.scrollTo(0, 0);
  }, [key]);

  return <SiteContent route={route} onNavigate={navigateTo} />;
}
