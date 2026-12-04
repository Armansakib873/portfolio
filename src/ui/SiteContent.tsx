/**
 * The semantic content layer. One component serves three jobs:
 * prerendered HTML for SEO, the 2D fallback/simple site, and (inert) markup
 * behind the 3D world. Keep it free of three.js imports.
 */
import { profile } from '../content/profile';
import { getProject } from '../content/projects';
import { routeToPath, type Route } from '../app/routes';
import { STATIONS, STATION_IDS } from '../world/layout';
import { External, Link } from './site/Link';
import { NavContext } from './site/navContext';
import {
  AboutPage,
  ContactPage,
  HomePage,
  ProjectPage,
  ProjectsPage,
  SkillsPage,
} from './site/Pages';

interface Props {
  route: Route;
  onNavigate?: (path: string) => void;
}

export function SiteContent({ route, onNavigate }: Props) {
  const project = route.slug ? getProject(route.slug) : undefined;

  return (
    <NavContext value={onNavigate}>
      <div
        data-route={routeToPath(route)}
        className="site flex min-h-dvh flex-col font-body text-ink"
      >
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="site-header">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
            <Link href="/" className="wordmark">
              {profile.wordmark}
            </Link>
            <nav aria-label="Main">
              <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm uppercase">
                {STATION_IDS.map((id) => (
                  <li key={id}>
                    <Link
                      href={STATIONS[id].path}
                      current={route.station === id && (!route.slug || id !== 'assembly')}
                    >
                      {STATIONS[id].navLabel}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-5 py-10"
        >
          {route.station === 'core' && <HomePage />}
          {route.station === 'assembly' && !project && <ProjectsPage />}
          {project && <ProjectPage project={project} />}
          {route.station === 'schematics' && <SkillsPage />}
          {route.station === 'archive' && <AboutPage />}
          {route.station === 'comms' && <ContactPage />}
        </main>

        <footer className="mt-auto border-t border-graphite">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-3 px-5 py-6 font-mono text-xs text-ink/75">
            <p>
              © {profile.name} · {profile.location}
            </p>
            <p className="flex gap-4">
              <External href={profile.links.github}>GitHub</External>
              <External href={profile.links.linkedin}>LinkedIn</External>
              <External href={`mailto:${profile.email}`}>Email</External>
            </p>
          </div>
        </footer>
      </div>
    </NavContext>
  );
}
