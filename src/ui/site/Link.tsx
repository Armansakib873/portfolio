/** Internal link: real <a href> for crawlers, client-side navigation when JS runs. */
import { useContext, type MouseEvent, type ReactNode } from 'react';
import { withBase } from '../../app/routes';
import { NavContext } from './navContext';

interface Props {
  href: string;
  children: ReactNode;
  current?: boolean;
  className?: string;
}

export function Link({ href, children, current, className }: Props) {
  const onNavigate = useContext(NavContext);
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };
  return (
    <a
      href={withBase(href)}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className={className ?? 'site-link'}
    >
      {children}
    </a>
  );
}

/** External link that opens in a new tab and says so to screen readers. */
export function External({ href, children, className }: Omit<Props, 'current'>) {
  const mail = href.startsWith('mailto:');
  return (
    <a
      href={href}
      className={className ?? 'site-link'}
      {...(mail ? {} : { target: '_blank', rel: 'noreferrer' })}
    >
      {children}
      {!mail && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}
