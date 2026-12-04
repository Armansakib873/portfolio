import { profile } from './profile';

/** Channels shown at the COMMS station (and in the 2D contact page). */
export interface Channel {
  id: string;
  label: string;
  /** What the visitor sees, e.g. the address or handle. */
  value: string;
  href: string;
  /** Particle icon drawn at the pedestal (original, generic icons). */
  icon: 'mail' | 'code' | 'network';
  action: string;
}

export const channels = [
  {
    id: 'email',
    label: 'Email',
    value: profile.email,
    href: `mailto:${profile.email}`,
    icon: 'mail',
    action: 'Send email',
  },
  {
    id: 'github',
    label: 'GitHub',
    value: profile.links.github.replace(/^https:\/\//, ''),
    href: profile.links.github,
    icon: 'code',
    action: 'Open repositories',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    value: 'LinkedIn profile',
    href: profile.links.linkedin,
    icon: 'network',
    action: 'Open profile',
  },
] satisfies Channel[];
