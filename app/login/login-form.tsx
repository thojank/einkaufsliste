"use client";
import { useActionState } from "react";
import { Banner, Button, Field, Input } from "../vianne";
import { signIn } from "./actions";

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="weiter" value={returnTo} />
      <Field label="E-Mail"><Input name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Passwort">
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state.error && <Banner kind="error" title={state.error} live />}
      <Button type="submit" fullWidth disabled={pending}>Anmelden</Button>
    </form>
  );
}
