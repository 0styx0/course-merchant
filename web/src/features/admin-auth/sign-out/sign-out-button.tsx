"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

import { signOutAction } from "./sign-out.action";

// The `!` on text-meta makes it beat Button's own text-base, which the
// generated CSS places after text-meta, so class merging alone would lose.
const NAV_PILL_CLASSES =
  "h-auto min-h-11 min-w-0 rounded-full px-4 text-meta! font-medium";

// Reads the form's status, so it must render inside the form.
function SignOutSubmit() {
  const { pending: isSigningOut } = useFormStatus();

  // Not disabled: a disabled button drops the keyboard focus.
  return (
    <Button
      type="submit"
      variant="outline"
      aria-busy={isSigningOut}
      className={NAV_PILL_CLASSES}
    >
      {isSigningOut ? (
        <>
          <LoaderCircle aria-hidden="true" className="animate-spin" />
          Signing out…
        </>
      ) : (
        "Sign out"
      )}
    </Button>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <SignOutSubmit />
    </form>
  );
}
