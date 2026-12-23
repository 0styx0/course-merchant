import type { Metadata } from "next";

import { SignInForm } from "@/features/admin-auth/sign-in/sign-in-form";
import { AdminHeader } from "@/features/site-layout/header/admin-header";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

// Outside the signed-in layout, so the page draws its own header and reads no cookie.
export default function AdminLoginPage() {
  return (
    <>
      <AdminHeader destinations={[]} />
      <main className="mx-auto w-full max-w-md px-6 py-12">
        <h1 className="font-heading text-h2 md:text-h1">Sign in.</h1>
        <SignInForm />
      </main>
    </>
  );
}
