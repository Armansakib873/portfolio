import { createContext } from 'react';

/** Client-side navigation for content links (undefined during SSR). */
export const NavContext = createContext<((path: string) => void) | undefined>(undefined);
