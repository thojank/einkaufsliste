"use client";
import { useActionState } from "react";
import { signIn } from "./actions";

export function LoginForm({ returnTo }: { returnTo: string }) {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="weiter" value={returnTo} />
      <label>
        E-Mail
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Passwort
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <p role="status" className="alert">{state.error}</p>
      <button disabled={pending}>Anmelden</button>
    </form>
  );
}
