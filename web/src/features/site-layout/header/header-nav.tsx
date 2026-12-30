import type { ReactNode } from "react";

import { pageFrameClasses } from "../page-frame/page-frame-classes";
import { HeaderNavLink } from "./header-nav-link";
import { PhoneMenu, type NavDestination } from "./phone-menu";

export const wordmarkClasses =
  "flex min-h-11 items-center font-heading text-h3";

export function HeaderNav({
  wordmark,
  destinations,
  trailingAction,
}: {
  wordmark: ReactNode;
  destinations: NavDestination[];
  trailingAction?: ReactNode;
}) {
  return (
    <nav
      aria-label="Main"
      className={`${pageFrameClasses} flex h-full items-center justify-between`}
    >
      {wordmark}
      {destinations.map(({ href, label }) => (
        <HeaderNavLink
          key={href}
          href={href}
          className="hidden min-h-11 items-center text-meta font-medium md:flex"
        >
          {label}
        </HeaderNavLink>
      ))}
      {trailingAction && <div className="hidden md:flex">{trailingAction}</div>}
      {destinations.length > 0 && (
        <div className="md:hidden">
          <PhoneMenu
            destinations={destinations}
            trailingAction={trailingAction}
          />
        </div>
      )}
    </nav>
  );
}
