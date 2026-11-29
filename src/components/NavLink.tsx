import type { ReactNode } from 'react';
import { parseRoute } from '../lib/share';

export function NavLink({
  to,
  children,
  className = '',
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  const route = parseRoute(window.location.hash);
  const current =
    (to === '/' && route.name === 'home') ||
    (to !== '/' && window.location.hash.startsWith(`#${to}`));
  return (
    <a
      href={`#${to}`}
      className={`navlink ${current ? 'is-current' : ''} ${className}`}
      aria-current={current ? 'page' : undefined}
    >
      {children}
    </a>
  );
}
