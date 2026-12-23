"use client";

import { useActionState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { ProblemAlert } from "@/components/problem-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signInAction, type SignInFormState } from "./sign-in.action";

const EMPTY_FORM_STATE: SignInFormState = { state: "empty" };

function SignInButton({ isPending }: { isPending: boolean }) {
  // Not disabled: a disabled button drops the keyboard focus.
  return (
    <Button type="submit" aria-busy={isPending} className="w-full">
      {isPending ? (
        <>
          <LoaderCircle aria-hidden="true" className="animate-spin" />
          Signing in…
        </>
      ) : (
        <>
          Sign in <span aria-hidden="true">→</span>
        </>
      )}
    </Button>
  );
}

function SignInFields({
  keptEmail,
  isPending,
}: {
  keptEmail: string | undefined;
  isPending: boolean;
}) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
        <Input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={keptEmail}
          readOnly={isPending}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
        <Input
          id="sign-in-password"
          name="password"
          type="password"
          autoComplete="current-password"
          readOnly={isPending}
        />
      </Field>
    </>
  );
}

export function SignInForm() {
  const [state, signIn, isPending] = useActionState(
    signInAction,
    EMPTY_FORM_STATE,
  );

  function refuseSecondPressWhileSigningIn(event: FormEvent<HTMLFormElement>) {
    // The API limits tries per email and counts each one, so a second press must send nothing.
    if (isPending) event.preventDefault();
  }

  return (
    <form
      noValidate
      action={signIn}
      onSubmit={refuseSecondPressWhileSigningIn}
      className="mt-6 space-y-4"
    >
      {state.state === "failure" && <ProblemAlert problem={state.problem} />}
      <SignInFields
        keptEmail={state.state === "failure" ? state.email : undefined}
        isPending={isPending}
      />
      <SignInButton isPending={isPending} />
    </form>
  );
}
