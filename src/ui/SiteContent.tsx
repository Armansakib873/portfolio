/**
 * The semantic content layer. One component serves three jobs:
 * prerendered HTML for SEO, the 2D fallback/simple site, and the accessible
 * outline behind the 3D world. Keep it free of three.js imports.
 */
import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import { profile } from '../content/profile';
import { getProject, projects } from '../content/projects';
import { skillGroups } from '../content/skills';
import { timeline } from '../content/timeline';
import { routeToPath, withBase, type Route } from '../app/routes';
import { STATIONS, STATION_IDS } from '../world/layout';

interface Props {
  route: Route;
  onNavigate?: (path: string) => void;
}

const NavContext = createContext<((path: string) => void) | undefined>(undefined);

/** Internal link: real <a href> for crawlers, client-side navigation when JS runs. */
function Link(props: { href: string; children: ReactNode; current?: boolean }) {
  const onNavigate = useContext(NavContext);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(props.href);
  };
  return (
    <a
      href={withBase(props.href)}
      onClick={onClick}
      aria-current={props.current ? 'page' : undefined}
      className="underline-offset-4 hover:text-core hover:underline aria-[current=page]:text-core"
    >
      {props.children}
    </a>
  );
}

const H2 = ({ children }: { children: ReactNode }) => (
  <h2 className="font-display text-2xl tracking-widest text-core uppercase">{children}</h2>
);

export function SiteContent({ route, onNavigate }: Props) {
  const project = route.slug ? getProject(route.slug) : undefined;

  return (
    <NavContext value={onNavigate}>
      <div
        data-route={routeToPath(route)}
        className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-10 px-6 py-10 font-body text-ink"
      >
        <header className="flex flex-col gap-4 border-b border-graphite pb-6">
          <p className="font-mono text-sm tracking-[0.3em] text-core">{profile.wordmark}</p>
          <nav aria-label="Main">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-sm uppercase">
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
        </header>

        <main id="main" className="flex flex-col gap-8">
          {route.station === 'core' && (
            <section aria-labelledby="h-home" className="flex flex-col gap-4">
              <h1 id="h-home" className="font-display text-4xl leading-tight text-white">
                {profile.name}
              </h1>
              <p className="font-mono text-gold uppercase">{profile.role}</p>
              <p className="text-lg">{profile.positioning}</p>
              <p className="text-ink/80">{profile.manifesto}</p>
              <p>
                <Link href="/assembly">See the projects →</Link>
              </p>
            </section>
          )}

          {route.station === 'assembly' && !project && (
            <section aria-labelledby="h-projects" className="flex flex-col gap-6">
              <h1 id="h-projects" className="font-display text-3xl text-white">
                Projects
              </h1>
              <ul className="flex flex-col gap-6">
                {projects.map((p) => (
                  <li key={p.slug} className="border-l-2 border-core/50 pl-4">
                    <p className="font-mono text-xs text-core">
                      {p.code} · {p.year}
                    </p>
                    <h2 className="text-xl text-white">
                      <Link href={`/projects/${p.slug}`}>{p.title}</Link>
                    </h2>
                    <p className="text-ink/80">{p.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project && (
            <article aria-labelledby="h-project" className="flex flex-col gap-5">
              <p className="font-mono text-xs text-core">
                {project.code} · {project.year} · {project.role}
              </p>
              <h1 id="h-project" className="font-display text-3xl text-white">
                {project.title}
              </h1>
              <p className="text-lg">{project.tagline}</p>
              <img
                src={withBase(project.media.cover.src)}
                alt={project.media.cover.alt}
                width={1600}
                height={900}
                loading="lazy"
                className="aspect-video w-full border border-graphite object-cover"
              />
              <ul aria-label="Stack" className="flex flex-wrap gap-2 font-mono text-xs">
                {project.stack.map((s) => (
                  <li key={s} className="border border-core/40 px-2 py-1 text-core">
                    {s}
                  </li>
                ))}
              </ul>
              <H2>Problem</H2>
              <p>{project.caseStudy.problem}</p>
              <H2>Solution</H2>
              <p>{project.caseStudy.solution}</p>
              <H2>Result</H2>
              <p>{project.caseStudy.result}</p>
              <p className="flex gap-6 font-mono text-sm">
                {project.links.live && <a href={project.links.live}>Live site ↗</a>}
                {project.links.repo && <a href={project.links.repo}>Source code ↗</a>}
              </p>
              <p>
                <Link href="/assembly">← All projects</Link>
              </p>
            </article>
          )}

          {route.station === 'schematics' && (
            <section aria-labelledby="h-skills" className="flex flex-col gap-6">
              <h1 id="h-skills" className="font-display text-3xl text-white">
                Skills
              </h1>
              {skillGroups.map((g) => (
                <div key={g.id} className="flex flex-col gap-2">
                  <H2>{g.label}</H2>
                  <ul className="flex flex-wrap gap-2">
                    {g.skills.map((s) => (
                      <li key={s} className="border border-graphite px-3 py-1 text-sm">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {route.station === 'archive' && (
            <section aria-labelledby="h-about" className="flex flex-col gap-6">
              <h1 id="h-about" className="font-display text-3xl text-white">
                About
              </h1>
              <p>{profile.bio}</p>
              <H2>Timeline</H2>
              <ol className="flex flex-col gap-5">
                {timeline.map((t) => (
                  <li key={t.id} className="border-l-2 border-gold/60 pl-4">
                    <p className="font-mono text-xs text-gold uppercase">
                      {t.kind} · {t.start}
                      {t.end ? ` – ${t.end}` : t.kind === 'work' ? ' – present' : ''}
                    </p>
                    <h3 className="text-lg text-white">{t.title}</h3>
                    <p className="text-sm text-ink/70">
                      {t.org}, {t.place}
                    </p>
                    <ul className="mt-1 list-disc pl-5 text-sm">
                      {t.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {route.station === 'comms' && (
            <section aria-labelledby="h-contact" className="flex flex-col gap-4">
              <h1 id="h-contact" className="font-display text-3xl text-white">
                Contact
              </h1>
              <p>
                Based in {profile.location}. Open to lab, health-tech and software collaborations.
              </p>
              <ul className="flex flex-col gap-2 font-mono">
                <li>
                  Email: <a href={`mailto:${profile.email}`}>{profile.email}</a>
                </li>
                <li>
                  GitHub: <a href={profile.links.github}>github.com/Armansakib873</a>
                </li>
                <li>
                  LinkedIn: <a href={profile.links.linkedin}>LinkedIn profile</a>
                </li>
              </ul>
            </section>
          )}
        </main>

        <footer className="mt-auto border-t border-graphite pt-6 font-mono text-xs text-ink/60">
          © {profile.name}
        </footer>
      </div>
    </NavContext>
  );
}
