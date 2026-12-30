import type { ReactNode } from "react";

import { SITE_NAME } from "@/lib/site-config/site-name";

import { HeaderNav, wordmarkClasses } from "./header-nav";
import type { NavDestination } from "./phone-menu";

export function AdminHeader({
  destinations,
  trailingAction,
}: {
  destinations: NavDestination[];
  trailingAction?: ReactNode;
}) {
  return (
    <header className="h-14 md:h-18 bg-background">
      <HeaderNav
        wordmark={<span className={wordmarkClasses}>{SITE_NAME} · Admin</span>}
        destinations={destinations}
        trailingAction={trailingAction}
      />
    </header>
  );
}
