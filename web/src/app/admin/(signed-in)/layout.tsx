import type { ReactNode } from "react";

import { SignOutButton } from "@/features/admin-auth/sign-out/sign-out-button";
import { AdminHeader } from "@/features/site-layout/header/admin-header";

const ADMIN_DESTINATIONS = [
  { href: "/admin/courses/new", label: "New course" },
  { href: "/admin/students", label: "Students" },
];

// Each admin page renders its own <main>, so this layout adds only the header.
export default function AdminSignedInLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <AdminHeader
        destinations={ADMIN_DESTINATIONS}
        trailingAction={<SignOutButton />}
      />
      {children}
    </>
  );
}
